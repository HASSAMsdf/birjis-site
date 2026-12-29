// The element card, the bottom sheet, toasts and the click feedback of the live cockpit (docs/flight-contract.md, "Interaction").
// Arabic RTL HTML over the scene: nothing here draws into a canvas or the 3D scene. Every text is escaped; Latin words, numbers and
// units sit inside <bdi dir="ltr">.
//
// createUI({ root, controls, hotspots, facts, values?, sys?, onControl?(id), onCardClose?(), cardRoot?, sheetRoot?, toastRoot? }) ->
//   { card(id, sys), closeCard(), sheet(ids, handlers), closeSheet(), update(sys), toast(text, ms?), feedback(), setMuted(bool), suspend(bool) (the page out of sight),
//     cardId, sheetIds, el, destroy() }
//   controls  data/cockpit-controls.json (whole object: its "groups" name a sheet of several elements) or its controls array
//   hotspots  content/c172/cockpit.json (or its hotspots array): the «اقرأ عنه» text of each element's "hotspot"
//   facts     the "birjis:facts" map {key:{value,unit,status}} (main.js passes it): {{fact:key}} shows only a verified value, a
//             needs_review fact «قيد التحقق», an unknown key «؟» (the rule of site/v2/cockpit/embed.js factTxt)
//   values    P of sim/params.js (or the parsed data/c172s-training-values.json): {{v:id}} / {{v:id[i]}} in a control's fn_ar
//             and note_ar shows «value unit» (see factTxt)
//   onControl when given, the card of an operable element has a «تحكّم به بأزرار كبيرة» button that calls onControl(id)
//   cardRoot  when given, the card is put there (in a host of its own) instead of over the scene in root (the page docks it over
//             its mode panel, decision ق57)
//   sheetRoot when given, the bottom sheet is put there too (in a host of its own; the flight screen docks it over its mode panel,
//             decision ق140, so that it never covers the flight controls on the stage's edges); the toast then stays where it is
//   toastRoot when given, the toast is put there, in the page's flow (main.js: the column of words over the scene)
// card(id, sys): name_ar, name_en (dir ltr), the live state in words, what it does (the control's fn_ar when present, else the
//   «اقرأ عنه» part opens by itself), note_ar, and «اقرأ عنه» with the hotspot's desc_ar. update(sys) refreshes the state line of the
//   open card and every live value of the open sheet (cheap: call it when sys changed or once a frame).
// sheet(ids, handlers): a bottom sheet with the right big control per element (see sheetKind). handlers = { sys, set(id, v),
//   press(id), release(id), turn(id, n), move(id, [dx, dy]), title?, about?(), returnFocus?, onClose?(), pick?(id) }: each input goes to
//   handlers.set/press/release/turn/move when given, else straight to handlers.sys (sys.set/press/release/turn/move): a plain
//   input, never a decoration. A sheet of TILE_MIN elements or more shows its keys and two-way switches as tiles (.fl-tile, one
//   big button per element, breakers by bus); with handlers.zoom a «كبّر المنطقة» button in its head closes it and calls zoom()
//   (handlers.zoom = [{ label, ids, fn }]: one button each, in a row under the title when there are several; zoomList),
//   and handlers.note is a line under the title; handlers.about = a function: «ما هذا؟» in the head closes the sheet and calls it (the
//   element's card). A knob with positions.push has a push button saying what the push does (pushInfo: SYNC, CRSR,
//   PAN, ID, SQ, the tune box, MENU), held while pressed and pressed-looking while what it switches is on; a map joystick
//   (positions.stick) has its range − / +, its PAN push and a 2-D pad that moves the map pointer (sys.move) while PAN is on.
//   With pick(id) the sheet is a chooser (the quiz's group target): one big button per element, that calls pick(id) and closes.
//   With pick and choices = [{ key, name_ar, name_en? }] its buttons are those choices instead (a whole group as one choice), and
//   pick gets the chosen key.
//   The sheet closes on Escape, its close button or a tap outside it, and gives the focus back (Escape and the close button) to
//   handlers.returnFocus or to what had it before.
// toast(text | parts, ms?): a short message at the foot of the screen. parts = an array of Arabic strings and { ltr } objects; each
//   { ltr } (a Latin name such as an annunciation) goes into its own <bdi dir="ltr">; { ltr: [names] } is a Latin list: one
//   <bdi dir="ltr"> that reads left to right, «A, B», each name in its own unbreakable <bdi> (an Arabic comma between two Latin
//   names sat against the second one: «LOW VOLTS ،OIL PRESSURE»). Everything is set as text, never as HTML. No parts (an empty
//   array or string): the toast on show goes now.
// feedback(): a short generated click (Web Audio; the AudioContext is made on the first user gesture, no audio file) and
//   navigator.vibrate?.(10).
// The pure helpers (esc, factTxt, sheetKind, stateOf, stateHTML, stateText, cardHTML, softkeyLabel, ...) need no DOM, so
// tests/sim/ui.test.mjs runs them in Node.

import { LABELS } from "./layout.js";

// the page's small icons inside text (one set, drawn in the text's colour)
export const LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 10V7.5a5 5 0 0 1 10 0V10" fill="none" stroke="currentColor" stroke-width="2"/><rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor"/></svg>';
export const WARN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4 2.8 20h18.4L12 4Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4.6M12 17.2v.1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
export const HINT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 18.5h6M10 21.5h4M8.5 15.5a6.5 6.5 0 1 1 7 0c-.6.4-1 .9-1 1.6h-5c0-.7-.4-1.2-1-1.6Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// An Arabic text as HTML, escaped, with each Latin run (a name such as «A/P TRIM DISC», «AVN BUS 2», «MFD») inside its own <bdi>
// (the rule of site/v2/render.mjs): a neutral beside it (a bracket, «؟», «:») then keeps its place in the Arabic sentence. A run
// that brackets enclose whole goes into the <bdi> with its brackets, and a short one (NOWRAP_MAX characters, the brackets counted)
// is never split across two lines (class fl-nw): split, each line of it is reordered on its own and the brackets cross
// («A/P TRIM) … ؟(DISC»). Without it a closing bracket after a Latin run at the end of a line jumps to the line's other end
// («(AVN BUS 2 (2»).
const LATIN_RUN = /[A-Za-z][A-Za-z0-9 _.,'’/+\-–×:]*[A-Za-z0-9]|[A-Za-z]/g;
const NOWRAP_MAX = 24;   // UI: the longest Latin run kept on one line (wider ones may wrap on a 360 px phone)
export function bidi(s) {
  const t = String(s ?? "");
  let o = "", last = 0;
  for (const m of t.matchAll(LATIN_RUN)) {
    let a = m.index, b = a + m[0].length;
    if (t[a - 1] === "(" && t[b] === ")") { a--; b++; }
    o += esc(t.slice(last, a)) + `<bdi${b - a <= NOWRAP_MAX ? ' class="fl-nw"' : ""}>${esc(t.slice(a, b))}</bdi>`;
    last = b;
  }
  return o + esc(t.slice(last));
}

// {{fact:key}} -> «value unit» (verified facts only); a fact still under review «قيد التحقق»; an unknown key «؟»
// {{v:id}} / {{v:id[i]}} (a row of data/c172s-training-values.json, given as `values`) -> «value unit» inside <bdi dir="ltr">, the
//   value in Western digits. The unit is left out when the text already names it right after the token (an Arabic unit word such as
//   «قدم» or «فولت», or the unit itself) or when another token follows after «و» / "and" / "to" (a list: the unit comes once, after
//   the last). An unknown id, or no `values`, gives «؟».
const NF = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });
const UNIT_WORDS = {
  ft: ["قدم", "أقدام", "feet", "foot"], s: ["ثانية", "ثوان", "seconds", "second"], psi: ["رطل", "psi"], V: ["فولت", "volts", "volt"],
  A: ["أمبير", "amps", "amp"], MHz: ["ميغاهرتز", "ميغاهيرتز"], kHz: ["كيلوهرتز", "كيلوهيرتز"], "°": ["درجة", "درجات", "degrees"],
  kt: ["عقدة", "عقد", "knots"], fpm: ["قدم في الدقيقة"], gal: ["غالون", "gallons"], rpm: ["دورة في الدقيقة"],
};
const LIST_NEXT = /^\s*(?:و|and\s|to\s|-|–|,)\s*\{\{v:/;
function valueRow(vals, id) {
  if (!vals) return null;
  if (typeof vals.entry === "function") { try { return typeof vals.has === "function" && !vals.has(id) ? null : vals.entry(id); } catch { return null; } }
  if (Array.isArray(vals.values)) return vals.values.find((r) => r && r.id === id) || null;
  if (vals instanceof Map) return vals.get(id) || null;
  return vals[id] || null;
}
function unitNamedAfter(unit, rest) {
  const w = rest.replace(/^\s+/, "");
  return [...(UNIT_WORDS[unit] || []), unit].some((word) => word && w.startsWith(word) && !/^[A-Za-z]/.test(w.slice(word.length)));
}
// The text around the tokens goes through bidi(); each token's HTML is kept aside meanwhile (a private-use mark stands in for it)
// factTxt escapes the rest of the text (the controls table, tools/flight/controls_table.mjs, isolates it its own way); factHTML,
// for the cards, sheets and modes, also puts each Latin run of it in a <bdi> (bidi)
export const factTxt = (s, facts = {}, values = null) => factWith(esc, s, facts, values);
export const factHTML = (s, facts = {}, values = null) => factWith(bidi, s, facts, values);
function factWith(fmt, s, facts, values) {
  const FA = facts || {}, kept = [];
  const keep = (html) => `\uE000${kept.push(html) - 1}\uE001`;
  const raw = String(s ?? "").replace(/[\uE000\uE001]/g, "").replace(/\{\{fact:([a-z0-9_.]+)\}\}/g, (_, k) => {
    const f = FA[k];
    if (f && f.status === "verified") return keep(`<bdi class="fact">${esc(f.value)}${f.unit ? (/^°|^%/.test(f.unit) ? "" : " ") + esc(f.unit) : ""}</bdi>`);
    return keep(f ? `<span class="nr" data-k="${esc(k)}" title="هذه القيمة قيد التحقق من مصدر منشور">قيد التحقق</span>` : "؟");
  }).replace(/\{\{v:([A-Za-z0-9_.]+)(?:\[(\d+)\])?\}\}/g, (m, id, i, off, all) => {
    const r = valueRow(values, id);
    let x = r ? r.value : undefined;
    if (i !== undefined) x = Array.isArray(x) ? x[Number(i)] : undefined;
    if (typeof x !== "number" && typeof x !== "string") return keep("؟");
    const rest = all.slice(off + m.length), unit = r.unit ? String(r.unit) : "";
    const bare = !unit || LIST_NEXT.test(rest) || unitNamedAfter(unit, rest);
    const n = typeof x === "number" ? NF.format(x) : x;
    return keep(`<bdi class="fact" dir="ltr">${esc(n)}${bare ? "" : (/^°|^%/.test(unit) ? "" : " ") + esc(unit)}</bdi>`);
  });
  return fmt(raw).replace(/\uE000(\d+)\uE001/g, (_, n) => kept[Number(n)]);
}

export const controlsList = (c) => (Array.isArray(c) ? c : c && Array.isArray(c.controls) ? c.controls : []);
export const groupsOf = (c) => (c && !Array.isArray(c) && c.groups) || {};
export const hotspotList = (h) => (Array.isArray(h) ? h : h && Array.isArray(h.hotspots) ? h.hotspots : []);

// ---- positions in words
export const POS_AR = {
  ON: "مشغّل", OFF: "مطفأ", ARM: "جاهز", TEST: "اختبار", SET: "مشدودة", IN: "مدفوع", OUT: "مسحوب", EMPTY: "لا شيء موصول",
  PLUGGED: "جهاز موصول", LEFT: "الخزان الأيسر", RIGHT: "الخزان الأيمن", BOTH: "الاثنان", R: "الأيمن فقط", L: "الأيسر فقط",
  START: "تشغيل المحرك", RESET: "إعادة الضبط",
};
const KEY_POS_AR = {
  "fuel.shutoff": { ON: "مفتوح", OFF: "مغلق" },
  "fuel.selector": { LEFT: "الخزان الأيسر", BOTH: "الخزانان", RIGHT: "الخزان الأيمن" },
  "eng.mags": { OFF: "مطفأ", R: "المغنيط الأيمن فقط", L: "المغنيط الأيسر فقط", BOTH: "المغنيطان", START: "تدوير المحرك" },
  "elec.stby": { ARM: "جاهزة للتغذية", OFF: "مطفأة", TEST: "اختبار" },
  "air.alt_static": { ON: "مسحوب: المصدر البديل", OFF: "مدفوع: المصدر العادي" },
  "ctl.park": { OFF: "محرَّرة", SET: "مشدودة" },
  "elt.mode": { AUTO: "تلقائي: يرسل إذا اصطدمت الطائرة", ARM: "جاهز", ON: "يرسل إشارة الطوارئ", RESET: "إعادة الضبط" },
  "ap.met_l": { "NOSE UP": "مسحوب للخلف: المقدمة لفوق", OFF: "متروك في الوسط", "NOSE DN": "مدفوع للأمام: المقدمة لتحت" },
  "ap.met_r": { "NOSE UP": "مسحوب للخلف: المقدمة لفوق", OFF: "متروك في الوسط", "NOSE DN": "مدفوع للأمام: المقدمة لتحت" },
  "disp.backup": { ON: "مضغوط", OFF: "غير مضغوط" },
};
const CB_AR = { IN: "مدفوع: الدائرة موصولة", OUT: "مسحوب: الدائرة مفصولة" };
const AUDIO_AR = { ON: "مفعّل", OFF: "غير مفعّل" };
export function posWord(c, p) {
  const k = (c && c.state_key) || "";
  const m = KEY_POS_AR[k] || (k.startsWith("cb.") ? CB_AR : k.startsWith("audio.") ? AUDIO_AR : null);
  return (m && m[p]) || POS_AR[p] || "";
}
const AXIS_AR = { pitch: "الميل الطولي", roll: "الميلان", rudder: "الدفّة", brake_left: "الفرامل اليسرى", brake_right: "الفرامل اليمنى" };

// ---- which big control the sheet gives an element
//   display: no control (state only) · positions: one button per position (toggle, rotary) · press: a big press button (momentary)
//   slider: range + − / + (a knob with min/max) · encoder: − / + (+ «مزامنة» when positions.push) · detents: one button per detent
//   (a lever with positions) · pad: a 2-D pad that springs back (a lever with axes: yoke, pedals)
export function sheetKind(c) {
  if (!c) return "display";
  const p = c.positions;
  if (c.type === "momentary") return "press";
  if ((c.type === "toggle" || c.type === "rotary") && Array.isArray(p)) return "positions";
  if (c.type === "knob" && p && !Array.isArray(p)) return p.encoder ? "encoder" : typeof p.min === "number" ? "slider" : "display";
  if (c.type === "lever" && Array.isArray(p)) return "detents";
  if (c.type === "lever" && p && Array.isArray(p.axes)) return "pad";
  return "display";
}
// the positions that spring back when let go (momentary_to: START -> BOTH, TEST -> OFF, RESET -> ARM)
export const springs = (c) => Object.keys((c && c.momentary_to) || {});
// a sheet of TILE_MIN elements or more shows its keys and two-way switches as tiles (one big button per element, in a grid: a
// breaker, an audio or AFCS key, a softkey), so a dense cluster's sheet stays short (decision ق53); the rest keep their sections
export const TILE_MIN = 4;
export const tileable = (c) => { const k = sheetKind(c); return k === "press" || (k === "positions" && Array.isArray(c.positions) && c.positions.length === 2 && !springs(c).length); };
// the Latin legend of a tile: a softkey's live label, a mic key's radio, a breaker's label, the legend painted on the key
export function tileLegend(c, sys) {
  const n = softkeyNumber(c);
  if (n) { const scr = softkeyScreen(c); return softkeyLabel(n, sys, scr) || (scr === "mfd" ? `MFD ${n}` : String(n)); }
  if (c.value !== undefined) return String(c.value);
  // the legend printed on the key (its own, or its twin's on the other bezel); none: "" and the tile leads with the Arabic
  // name (step L1c: the English name stood there in bold, «Cabin power outlet», «Auxiliary audio jack»)
  const L = LABELS[c.id] || (c.twin && LABELS[c.twin]);
  return c.label || (L && L[0]) || "";
}
export const pushOf = (c) => (c && c.positions && !Array.isArray(c.positions) && c.positions.push) || null;
// a map joystick (RANGE knob of either bezel): an encoder (turn = map range) with a push (PAN on/off) and a pan move (sys.move)
export const isStick = (c) => !!(c && c.positions && !Array.isArray(c.positions) && c.positions.stick);
// What a knob's push does (positions.push of the data: sync, cursor, pan, ident, squelch, tune_box, menu), in words, with its
// Latin legend and its live state: { kind, ar, latin, on, hint } (on: true/false for a push that switches something on and off,
// null for one that acts once; latin: what it switches between, or the legend of that function on the real knob).
const PUSH_AR = {
  sync: ["مزامنة", "SYNC"], cursor: ["إظهار المؤشر أو إخفاؤه", "CRSR"], pan: ["تحريك الخريطة", "PAN"], ident: ["سماع رمز المحطة", "ID"],
  squelch: ["فتح كاتم الضجيج", "SQ"], tune_box: ["نقل مربع الضبط", ""], menu: ["القائمة", "MENU"],
};
const PUSH_SYNC_AR = { "ap.hdg_bug": "مؤشر الاتجاه إلى اتجاه الطائرة الآن", "nav.crs": "المسار نحو المحطة أو النقطة الآن" };
export function pushInfo(c, sys) {
  const p = pushOf(c);
  if (!p) return null;
  const o = (sys && sys.out) || {}, av = o.av || {}, R = o.radio || {}, k = (c && c.state_key) || "";
  const screen = c.unit === "mfd" ? "mfd" : "pfd";
  const [ar, legend] = PUSH_AR[p] || ["اضغطه", String(p).toUpperCase()];
  let latin = legend, on = null, hint = "";
  const boxed = (kind) => { const n = R.tune && R.tune[kind]; return n ? R[String(n).toLowerCase()] || null : null; };
  switch (p) {
    case "sync": if (PUSH_SYNC_AR[k]) hint = PUSH_SYNC_AR[k]; break;
    case "pan": {
      const m = screen === "mfd" ? av.mfd && av.mfd.map : av.pfd && av.pfd.inset;
      if (m) on = !!m.pan;
      if (screen === "pfd" && m && !m.on) hint = "الخريطة الصغيرة مطفأة: شغّلها من مفتاح INSET أولاً";
      if (screen === "mfd" && m && m.joy && !m.joy.push) hint = `هذه الصفحة بلا مؤشر: ${STICK_PAN_PAGES_AR}`;
      break;
    }
    case "cursor": { const u = av[screen]; if (u) on = !!u.cursor; break; }
    case "squelch": { const r = boxed("com"); if (r) { on = !!r.sq; latin = `${legend} ${R.tune.com}`; } break; }
    case "ident": { const r = boxed("nav"); if (r) { on = !!r.id; latin = `${legend} ${R.tune.nav}`; } break; }
    case "tune_box": {
      const kind = k.includes("com") ? "com" : "nav", t = R.tune && R.tune[kind];
      latin = kind === "com" ? "COM1 ⇄ COM2" : "NAV1 ⇄ NAV2";
      if (t) hint = `المربع الآن على ${t}`;
      break;
    }
    case "menu": { const g = o.nav && o.nav.gi275; if (g) on = !!g.menu; break; }
    default: break;
  }
  return { kind: p, ar, latin, on, hint };
}
// the map a joystick moves: its range (NM), whether it is panning, and whether it is shown at all (the PFD's inset map). On the MFD
// the joystick acts on the page shown (out.av.mfd.map.joy, decision ق48): turns = turning changes something there, rings = the
// traffic page's ring pair it steps instead of the map range (ق47), pans = a push shows the map pointer there
export function stickMap(c, sys) {
  const av = sys && sys.out && sys.out.av;
  if (!isStick(c) || !av) return null;
  const mfd = c.unit === "mfd", m = mfd ? av.mfd && av.mfd.map : av.pfd && av.pfd.inset;
  if (!m) return null;
  const j = mfd ? m.joy || null : null, tf = j && j.turn === "rings" ? av.mfd.page && av.mfd.page.traffic : null;
  return { range_nm: tf ? tf.range_nm : m.range_nm, rings_nm: tf && Array.isArray(tf.rings_nm) ? tf.rings_nm.slice() : null, pan: !!m.pan,
    on: mfd ? true : !!m.on, pointer: m.pointer || null, turns: !j || !!j.turn, pans: !j || !!j.push };
}
// the joystick's readout: the traffic page's ring pair, the map range, or dashes on an MFD page without a map
const stickRange = (m) => (!m || !m.turns ? "---" : m.rings_nm ? `${m.rings_nm[0]}/${m.rings_nm[1]} NM` : Number.isFinite(Number(m.range_nm)) ? `${m.range_nm} NM` : "---");
const STICK_PAN_PAGES_AR = "الضغطة تُظهر مؤشر الخريطة في صفحات الخريطة الملاحية وأقرب النقاط وخطة الطيران وتخطيط الرحلة فقط";
export function softkeyNumber(c) { const m = /^(?:mfd_)?softkey_(\d+)$/.exec((c && c.id) || ""); return m ? Number(m[1]) : 0; }
// the display a softkey sits under: "mfd" for mfd_softkey_N, else "pfd"
export const softkeyScreen = (c) => (/^mfd_softkey_/.test((c && c.id) || "") ? "mfd" : "pfd");
// the label the avionics module writes above softkey n of that display (pfd or mfd), when there is one
export function softkeyLabel(n, sys, screen = "pfd") {
  const o = sys && sys.out;
  // the avionics wired in (step B2): out.av.pfd / out.av.mfd .softkeys = [12 { label, on, enabled }]; else the older shape
  const unit = o && o.av && o.av[screen];
  const sk = o && o.avionics && o.avionics.softkeys, row = unit && Array.isArray(unit.softkeys) ? unit.softkeys : sk ? sk[screen] : null;
  const e = Array.isArray(row) ? row[n - 1] : null;
  const l = e && typeof e === "object" ? e.label : e;
  return typeof l === "string" && l.trim() ? l.trim() : null;
}

// ---- the live state in words: [{ ar, latin }] (latin = position, value, unit: shown inside <bdi dir="ltr">)
const num = (x) => (Number.isFinite(Number(x)) && x !== null && x !== "" ? Number(x) : NaN);
const fx = (x, d) => (Number.isFinite(num(x)) ? num(x).toFixed(d) : "---");
const deg3 = (x) => (Number.isFinite(num(x)) ? String(Math.round(num(x))).padStart(3, "0") + "°" : "---");
const pct = (fr) => `${Math.round(fr * 100)}%`;
const spct = (x) => { const n = Math.round(x * 100); return `${n > 0 ? "+" : ""}${n}%`; };

function driven(key, out) {
  const r = out.radio || {}, ap = out.ap || {}, nav = out.nav || {};
  switch (key) {
    case "radio.nav_stby": case "radio.nav_active": return r.nav_active == null ? [] : [["الفعّال", `NAV ${fx(r.nav_active, 2)}`], ["الاحتياطي", fx(r.nav_stby, 2)]];
    case "radio.com_stby": case "radio.com_active": return r.com_active == null ? [] : [["الفعّال", `COM ${fx(r.com_active, 3)}`], ["الاحتياطي", fx(r.com_stby, 3)]];
    case "nav.baro_inhg": return nav.baro_inhg == null ? [] : [["ضبط الضغط", `${fx(nav.baro_inhg, 2)} inHg`]];
    case "nav.sb_baro_inhg": return nav.sb_baro_inhg == null ? [] : [["ضبط الضغط", `${fx(nav.sb_baro_inhg, 2)} inHg`]];
    case "nav.gi275_baro_inhg": {
      const g = nav.gi275 || {};
      if (g.menu && Array.isArray(g.menu.items)) return [["القائمة مفتوحة، المختار", g.menu.items[g.menu.item] || ""]];
      if (nav.gi275_baro_inhg == null) return [];
      return [["ضبط الضغط", g.unit === "HPA" && Number.isFinite(g.hpa) ? `${g.hpa} hPa` : `${fx(nav.gi275_baro_inhg, 2)} inHg`]];
    }
    case "nav.crs_deg": return nav.crs_deg == null ? [] : [["المسار المختار", `CRS ${deg3(nav.crs_deg)}`]];
    case "ap.hdg_bug_deg": return ap.hdg_bug_deg == null ? [] : [["مؤشر الاتجاه", `HDG ${deg3(ap.hdg_bug_deg)}`]];
    case "ap.alt_sel_ft": return ap.alt_sel_ft == null ? [] : [["الارتفاع المختار", `${Math.round(num(ap.alt_sel_ft))} ft`]];
    case "ap.on": return ap.on == null ? [] : [[ap.on ? "الطيار الآلي يعمل" : "الطيار الآلي لا يعمل", ap.on ? "AP" : ""]];
    case "ap.fd": return ap.fd == null ? [] : [[ap.fd ? "موجّه الطيران ظاهر" : "موجّه الطيران مخفي", ap.fd ? "FD" : ""]];
    case "ap.lmode": return ap.fd ? [["النمط الأفقي", ap.lmode]] : [];
    case "ap.vmode": return ap.fd ? [["النمط العمودي", ap.vmode]] : [];
    case "ap.vs_fpm":
      if (!ap.fd) return [];
      if (ap.vmode === "VS") return [["المعدل المختار", `${Math.round(num(ap.vs_fpm))} fpm`]];
      if (ap.vmode === "ALT") return [["الارتفاع المثبّت", `${Math.round(num(ap.alt_hold_ft))} ft`]];
      return [["زاوية الميل المثبّتة", `${fx(ap.pitch_ref_deg, 1)}°`]];
    case "radio.tx": return r.tx == null ? [] : [[r.tx ? "يرسل الآن" : "لا يرسل", r.mic || ""]];
    case "disp.reversion": return out.disp ? [[out.disp.reversion ? "الشاشتان في الوضع الاحتياطي" : "العرض العادي", out.disp.reversion ? "REVERSION" : ""]] : [];
    case "elec.alt_online": return out.elec ? [[out.elec.altOnline ? "المولّد يشحن" : "المولّد لا يشحن", ""]] : [];
    case "cabin.temp_c": {   // the cabin temperature, where it is heading, and whether hot air comes in (engine running, HT pulled)
      const cb = out.cabin;
      if (!cb || !Number.isFinite(num(cb.temp_c))) return [];
      const t = Math.round(num(cb.temp_c)), g = Math.round(num(cb.target_c));
      return [["حرارة المقصورة", `${t}°C`], ...(g !== t ? [[g > t ? "ترتفع نحو" : "تنخفض نحو", `${g}°C`]] : []), [cb.heating ? "هواء ساخن يدخل" : "لا هواء ساخن"]];
    }
    default: return [];
  }
}
// data/avionics.json, for the action under a softkey (createUI opts.avionics; a test sets it with setAvionics)
let AVX = null;
export function setAvionics(d) { AVX = d && d.softkeys ? d : null; }
// the action of the softkey c at the level its display shows now (data/avionics.json softkeys[display][level][n-1]); the MFD's keys
// run the PFD's levels in reversion (sim/avionics.js logical())
export function softkeyAction(c, out) {
  const n = softkeyNumber(c);
  if (!n || !AVX || !out || !out.av) return null;
  const scr = softkeyScreen(c), lv = out.av[scr] && out.av[scr].level;
  const d = scr === "mfd" && out.disp && out.disp.reversion ? "pfd" : scr;
  const row = lv ? (AVX.softkeys[d] || {})[lv] : null, e = Array.isArray(row) ? row[n - 1] : null;
  return (e && e.action) || null;
}
// the AFCS keys and CWS (decision ق55). With the avionics (out.av) the rule of sim/afcs.js: every key acts only while a display is on
// (keysOn), every mode needs the attitude (fdAvail: the AHRS), the vertical modes the air data too (vertKey, vnvKey: adcOk), and only
// the AP key the AUTO PILOT breaker (apBlock). Without the avionics the systems' own rule (sim/systems.js: AP power alone)
function afcsPower(k, out) {
  const pw = (out && out.pwr) || {}, yes = { on: true, unit: "" }, no = (unit) => ({ on: false, unit });
  if (!(out && out.av)) return pw.ap === false ? no("AUTO PILOT") : yes;
  if (!(pw.pfd || pw.mfd)) return no("PFD MFD");
  if (pw.ahrs === false) return no("AHRS");
  if (/^ap\.key_(alt|vs|flc|vnv)$/.test(k) && pw.adc === false) return no("ADC");
  if (k === "ap.key_ap" && pw.ap === false) return no("AUTO PILOT");
  return yes;
}
// the power a key or knob needs to act (the rules of sim/systems.js, sim/radios.js and sim/avionics.js), or null when it needs none:
// { on, unit } with unit the Latin name of the unit that is off ("" when it has no short name), and turnOnly when only the knob's
// turn needs that unit (its push still works). A knob or key on a display bezel needs that display (decision ق37; the AFCS keys keep
// their rule: afcsPower). A radio's knob follows the radio its tune box is on (COM1/COM2, NAV1/NAV2), a mic key the
// COM radio it transmits on (COM1 when the audio panel is off: its fail-safe), and a softkey whose action is the transponder's (XPDR,
// CODE, IDENT, the digits) the transponder (decision ق50)
// the words of a control that does nothing for want of power (step L1c: «الكهرباء مقطوعة», not «لا كهرباء», whose space the
// kaf of IBM Plex Sans Arabic swallows: «لاكهرباء»); the unit, when known, follows in a <bdi> (stateHTML)
export const CUT_AR = "الكهرباء مقطوعة";
export const NO_PWR = "لا يستجيب الآن: الكهرباء مقطوعة", NO_PWR_UNIT = "لا يستجيب الآن: الكهرباء مقطوعة عن";
export const NO_PWR_TURN = "الضغط ينقل المربع، أما الدوران فلا يستجيب الآن: الكهرباء مقطوعة عن الراديو المختار";
export function needsPower(c, out) {
  const pw = (out && out.pwr) || {}, R = (out && out.radio) || {}, k = c.state_key || "";
  const yes = { on: true, unit: "" }, no = (unit, turnOnly = false) => ({ on: false, unit, ...(turnOnly ? { turnOnly } : {}) });
  const bezel = (c.unit === "pfd" || c.unit === "mfd") && !k.startsWith("ap.key_");
  const radioKey = /^radio\.(nav_swap|com_swap|nav_outer|nav_inner|com_outer|com_inner|com_vol|nav_vol|com_sq|nav_id|ptt|ptt_hand|ptt_left)$/.test(k);
  const known = radioKey || /^(nav\.baro|nav\.crs|ap\.hdg_bug|ap\.alt_sel|ap\.alt_sel_outer|nav\.gi275_baro|ap\.cws)$/.test(k) || /^(pfd|fms|mfd|ap\.key_|audio)\./.test(k) || k.startsWith("ap.key_");
  if (!known) return null;
  if (bezel && pw[c.unit] === false) return no(c.unit.toUpperCase());
  const disp = !!(pw.pfd || pw.mfd);
  const unitOf = (kind) => {   // the radio the tune box is on
    const t = R.tune && R.tune[kind];
    return kind === "com" ? (t === "COM2" ? "com2" : "com1") : t === "NAV2" ? "nav2" : "nav1";
  };
  const radio = (kind, turnOnly = false) => {
    if (!disp) return no("");
    const u = unitOf(kind);
    return pw[u] === false ? no(u.toUpperCase(), turnOnly) : yes;
  };
  if (/^radio\.ptt/.test(k)) {
    if (out && out.audio && out.audio.powered && out.audio.pa) return pw.audio === false ? no("") : yes;   // PA: talks to the cabin
    const u = R.mic === "COM2" && !(out && out.audio && out.audio.powered === false) ? "com2" : "com1";
    return pw[u] === false ? no(u.toUpperCase()) : yes;
  }
  if (k === "radio.com_inner") return radio("com", true);
  if (k === "radio.nav_inner") return radio("nav", true);
  if (/^radio\.(com_)/.test(k)) return radio("com");
  if (/^radio\.(nav_)/.test(k)) return radio("nav");
  if (k === "nav.baro" || k === "nav.crs" || k === "ap.hdg_bug" || k === "ap.alt_sel" || k === "ap.alt_sel_outer") return disp ? yes : no("");
  if (k.startsWith("pfd.") || k.startsWith("fms.") || k.startsWith("mfd.")) {
    const scr = k.startsWith("mfd.") ? "mfd" : "pfd";
    if (pw[scr] === false) return no(scr.toUpperCase());
    const a = softkeyAction(c, out);
    if (a && a.startsWith("xpdr:") && pw.xpdr === false) return no("XPDR");
    return yes;
  }
  if (k === "nav.gi275_baro") return pw.gi275 === false ? no("") : yes;
  if (k.startsWith("ap.key_") || k === "ap.cws") return afcsPower(k, out);
  if (k.startsWith("audio.")) return pw.audio === false ? no("") : yes;
  return null;
}
function switchedLoad(c, pw) {   // a switched load that is ON: does it get power?
  const k = c.state_key || "";
  if (k.startsWith("lights.") && pw.lights) return pw.lights[k.slice(7)];
  if (k === "elec.pitot_heat") return pw.pitotHeat;
  if (k === "fuel.pump") return pw.fuelPump;
  return null;
}
function displayParts(c, out, add) {
  const pw = out.pwr || {};
  if (c.id === "pfd" || c.id === "mfd") { if (typeof pw[c.id] === "boolean") add(pw[c.id] ? "تعمل" : "مطفأة: الكهرباء مقطوعة"); if (c.id === "pfd" && pw.pfd && out.disp && out.disp.reversion) add("تعرض مؤشرات المحرك أيضاً", "REVERSION"); return; }
  if (c.id === "gi275") { if (typeof pw.gi275 === "boolean") add(pw.gi275 ? "يعمل" : "مطفأ: الكهرباء مقطوعة"); if (pw.gi275 && pw.gi275Battery) add("على بطاريته الداخلية"); return; }
  if (c.id === "eis") { if (out.disp) add("معروض على", out.disp.reversion ? "PFD" : "MFD"); if (out.eis && out.eis.valid === false) add("لا بيانات من وحدة المحرك: علامات X حمراء"); return; }
  if (c.id === "hour_meter") { if (out.eng && Number.isFinite(out.eng.hobbs_h)) add("القراءة", `${fx(out.eng.hobbs_h, 1)} h`); return; }
  if (c.id === "sb_ai") { if (Number.isFinite(out.vac_inhg)) add("الفاكيوم", `${fx(out.vac_inhg, 1)} inHg`); }
}

export function stateOf(c, sys) {
  if (!c) return [];
  const sw = (sys && sys.sw) || {}, out = (sys && sys.out) || {}, pw = out.pwr || null;
  const v = c.state_key && sw[c.state_key] !== undefined ? sw[c.state_key] : c.default;
  const parts = [];
  const add = (ar, latin = "") => parts.push({ ar, latin: latin == null ? "" : String(latin) });
  const kind = sheetKind(c);
  switch (kind) {
    case "display": displayParts(c, out, add); break;
    case "positions":
      add(posWord(c, v) || "الموضع", v);
      // the ELT's own lamp in the middle of its rocker (it lights while transmitting, from the WARN breaker)
      if (c.id === "elt" && v === "ON" && out.lamps) add(out.lamps.elt ? "المصباح مضاء" : "المصباح مطفأ: الكهرباء مقطوعة عن دائرته");
      break;
    case "press": {
      if (c.value !== undefined) {
        const on = v === c.value;
        add(c.state_key === "audio.mic" ? (on ? "مختار للإرسال" : "اضغطه لاختياره للإرسال") : on ? "مختار" : "اضغطه لاختياره", c.value);
        break;
      }
      add("اضغط");
      const n = softkeyNumber(c);
      if (n) { const scr = softkeyScreen(c), l = softkeyLabel(n, sys, scr); if (l) add("اسمه على الشاشة الآن", l); else add("مفتاح شاشة", scr === "mfd" ? `MFD ${n}` : String(n)); }
      if (out.lamps && out.lamps[c.id]) add("مضاء");
      break;
    }
    case "slider": {
      const { min, max } = c.positions, x = Number.isFinite(num(v)) ? num(v) : min, fr = max > min ? (x - min) / (max - min) : 0;
      if (c.state_key === "eng.throttle") add(fr <= 0.001 ? "مسحوب كله: خمول" : fr >= 0.999 ? "مدفوع كله: قدرة كاملة" : "مفتوح", pct(fr));
      else if (c.state_key === "eng.mixture") { if (fr <= 0.001) add("مسحوب كله: قطع الوقود", "IDLE CUTOFF"); else if (fr >= 0.999) add("مدفوع كله: غني كاملاً", "FULL RICH"); else add("بين الطرفين", pct(fr)); }
      else if (c.state_key === "ctl.trim") add(x > 0.005 ? "المقدمة لفوق" : x < -0.005 ? "المقدمة لتحت" : "في الوسط", spct(x));
      else if (Number.isFinite(c.auto_at) && x <= c.auto_at + 1e-9) add("على أوله: الشاشات تضبط إضاءتها بنفسها", "OFF");
      else add(fr <= 0.001 ? "على الصفر" : fr >= 0.999 ? "على الأقصى" : "مضبوط على", pct(fr));
      break;
    }
    case "encoder": {
      const m = stickMap(c, sys);
      if (m) {   // a map joystick: the range of its map, and the pan
        if (!m.on) add("الخريطة الصغيرة مطفأة");
        if (!m.turns) add("هذه الصفحة بلا خريطة: الدوران والضغط لا يغيّران شيئاً هنا");
        else if (m.rings_nm) add("حلقتا صفحة الحركة الجوية", stickRange(m));
        else add("مدى الخريطة", stickRange(m));
        if (m.pan) add("تحريك الخريطة مفعّل", "PAN"); else if (m.turns) add("تحريك الخريطة مطفأ", "PAN");   // said both ways: a line that comes and goes with the push would move the sheet's buttons under the finger
        break;
      }
      const d = c.drives ? driven(c.drives, out) : [];
      if (d.length) d.forEach(([a, l]) => add(a, l)); else add("عدد النقرات", String(Number.isFinite(num(v)) ? num(v) : 0));
      break;
    }
    case "detents": {
      add("الذراع على", `${v}°`);
      if (Number.isFinite(out.flaps_deg)) add("القلابات الآن", `${Math.round(out.flaps_deg)}°`);
      if (pw && pw.flapsMotor === false && Number.isFinite(out.flaps_deg) && Math.abs(out.flaps_deg - num(v)) > 0.5) add("القلابات لا تتحرك: الكهرباء مقطوعة عن محركها");
      break;
    }
    case "pad": {
      const axes = c.positions.axes, arr = Array.isArray(v) ? v : [];
      axes.forEach((a, i) => { const x = Number(arr[i]) || 0; add(AXIS_AR[a] || a, /^brake/.test(a) ? pct(Math.max(0, x)) : spct(x)); });
      break;
    }
    default: break;
  }
  if (kind !== "encoder" && c.drives && !(c.value !== undefined)) driven(c.drives, out).forEach(([a, l]) => add(a, l));
  if (pw) {
    const need = kind === "press" || kind === "encoder" || kind === "slider" || (kind === "positions" && (c.state_key || "").startsWith("audio.")) ? needsPower(c, out) : null;
    if (need && !need.on) add(need.turnOnly ? NO_PWR_TURN : need.unit ? NO_PWR_UNIT : NO_PWR, need.unit);
    if (kind === "positions" && v === "ON" && switchedLoad(c, pw) === false) add("الكهرباء مقطوعة عن الناقل");
  }
  return parts;
}
export const stateHTML = (parts) => parts.map((p) => `${bidi(p.ar)}${p.latin ? ` <bdi dir="ltr">${esc(p.latin)}</bdi>` : ""}`).join(" · ");
export const stateText = (parts) => parts.map((p) => (p.latin ? `${p.ar} ${p.latin}` : p.ar)).join("، ");

// the card's inner HTML (pure)
export function cardHTML(c, { hotspot = null, sys = null, facts = {}, values = null, control = false, titleId = "" } = {}) {
  if (!c) return "";
  const h = hotspot;
  const fn = typeof c.fn_ar === "string" && c.fn_ar.trim() ? c.fn_ar : "";
  const steps = h && Array.isArray(h.checklist_steps) && h.checklist_steps.length ? `<p class="fl-muted">في قائمة الفحص: ${h.checklist_steps.map(bidi).join("، ")}</p>` : "";
  const review = h && Array.isArray(h.needs_review) && h.needs_review.length ? `<p class="chip draft"><span>قيد التحقق: ${h.needs_review.map((n) => bidi(n && n.claim_ar)).join(" · ")}</span></p>` : "";
  const about = h ? `<details class="fl-read"${fn ? "" : " open"}><summary><span>اقرأ عنه${h.name_ar ? `: ${bidi(h.name_ar)}` : ""}</span></summary><p>${factHTML(h.desc_ar, facts)}</p>${steps}${review}</details>` : "";
  return `<div class="fl-card-head"><h3 class="fl-card-t"${titleId ? ` id="${esc(titleId)}"` : ""}>${bidi(c.name_ar)}</h3><button type="button" class="fl-x" data-close aria-label="أغلق البطاقة">×</button></div>
<p class="fl-en" dir="ltr" lang="en">${esc(c.name_en)}</p>
<p class="fl-state" data-state aria-live="off">${stateHTML(stateOf(c, sys))}</p>
${fn ? `<p class="fl-fn"><span class="fl-k">ماذا يفعل:</span> ${factHTML(fn, facts, values)}</p>` : ""}${c.note_ar ? `<p class="fl-note">${factHTML(c.note_ar, facts, values)}</p>` : ""}${about}${control ? `<button type="button" class="btn ghost fl-card-ctl" data-control>تحكّم به بأزرار كبيرة</button>` : ""}`;
}

// a sheet's zoom buttons (pure): handlers.zoom = a function (one «كبّر المنطقة», or handlers.zoomLabel) or [{ label, ids?, fn }] (one
// button each: a sheet whose elements need more than one frame, decision ق56) -> [{ label, ids, fn }]
export function zoomList(handlers = {}) {
  const z = handlers && handlers.zoom;
  if (typeof z === "function") return [{ label: handlers.zoomLabel || "كبّر المنطقة", ids: null, fn: z }];
  if (!Array.isArray(z)) return [];
  return z.filter((x) => x && typeof x.fn === "function").map((x) => ({ label: String(x.label || "كبّر المنطقة"), ids: Array.isArray(x.ids) ? x.ids.slice() : null, fn: x.fn }));
}

// ---------------------------------------------------------------- DOM part (browser only)
const CSS = `:where(.fl-ui){font-family:var(--font,system-ui,sans-serif);color:var(--ink,#FAFAFA);letter-spacing:0;line-height:1.6;font-size:16px}
:where(.fl-ui) bdi[dir="ltr"]{unicode-bidi:isolate;font-family:var(--mono,ui-monospace,monospace);font-size:.95em}
:where(bdi.fl-nw){white-space:nowrap}   /* the cards, sheets and the modes panel (modes.js) alike */
:where(.fl-ui) :focus-visible{outline:3px solid var(--accent,#FFB23E);outline-offset:2px}
:where(.fl-card){position:absolute;inset-inline-start:12px;inset-block-end:12px;z-index:20;inline-size:min(380px,calc(100% - 24px));max-block-size:min(60vh,calc(100% - 24px));overflow:auto;background:var(--panel,#111114);border:1px solid var(--line,#27272A);border-radius:16px;padding:12px 16px;box-shadow:var(--shadow,0 10px 30px rgba(0,0,0,.35))}
:where(.fl-card-head),:where(.fl-sheet-head){display:flex;align-items:center;justify-content:space-between;gap:8px}
:where(.fl-card-t),:where(.fl-sheet-t){margin:0;font-size:18px;line-height:1.4}
:where(.fl-en){margin:0 0 8px;color:var(--muted,#A1A1AA);font-size:14px;text-align:end}
:where(.fl-state){margin:0 0 8px}
:where(.fl-fn),:where(.fl-note),:where(.fl-muted){margin:0 0 8px}
:where(.fl-k),:where(.fl-note),:where(.fl-muted){color:var(--muted,#A1A1AA)}
:where(.fl-read) summary{cursor:pointer;min-block-size:44px;display:flex;align-items:center;color:var(--accent,#FFB23E)}
:where(.fl-read) p{margin:0 0 8px}
:where(.fl-x){min-inline-size:44px;min-block-size:44px;border:1px solid var(--line,#27272A);border-radius:12px;background:transparent;color:var(--ink,#FAFAFA);font:inherit;font-size:20px;line-height:1;cursor:pointer}
:where(.fl-card-ctl){margin-block-start:4px}   /* not .fl-ctl: that is the flight controls' overlay (controls.js, flight.css) */
:where(.fl-sheet){position:fixed;inset-inline:0;inset-block-end:0;z-index:40;max-block-size:min(72vh,72dvh);overflow:auto;overscroll-behavior:contain;background:var(--panel2,#18181B);border-block-start:1px solid var(--line,#27272A);border-start-start-radius:20px;border-start-end-radius:20px;padding-block:12px max(16px,env(safe-area-inset-bottom));padding-inline:max(16px,env(safe-area-inset-left),env(safe-area-inset-right));box-shadow:0 -10px 30px rgba(0,0,0,.35)}
:where(.fl-sheet:not([hidden])){animation:fl-up .24s ease-out}
@keyframes fl-up{from{transform:translateY(100%)}to{transform:none}}
@media (prefers-reduced-motion:reduce){:where(.fl-sheet:not([hidden])){animation:none}}
:where(.fl-sec){padding-block:10px;border-block-start:1px solid var(--line,#27272A)}
:where(.fl-sec-t){margin:0;font-size:16px}
:where(.fl-sec) .fl-state{color:var(--muted,#A1A1AA)}
:where(.fl-pos){display:flex;flex-wrap:wrap;gap:8px}
:where(.fl-big){min-inline-size:72px;min-block-size:52px;padding:6px 14px;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border:1px solid var(--line,#27272A);border-radius:12px;background:var(--panel,#111114);color:var(--ink,#FAFAFA);font:inherit;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
:where(.fl-big) small{font-size:13px}
:where(.fl-big[aria-pressed="true"]){background:var(--accent,#FFB23E);color:var(--accent-ink,#1A1000);border-color:var(--accent,#FFB23E)}
:where(.fl-big[data-lit]){box-shadow:inset 0 0 0 2px var(--ok,#52C28A)}
:where(.fl-big[data-down]),:where(.fl-step[data-down]){background:var(--accent2,#FF9A2E);color:var(--accent-ink,#1A1000)}
:where(.fl-press){min-inline-size:min(100%,240px);min-block-size:60px}
:where(.fl-row){display:flex;align-items:center;gap:10px}
:where(.fl-step){flex:none;min-inline-size:56px;min-block-size:56px;border:1px solid var(--line,#27272A);border-radius:12px;background:var(--panel,#111114);color:var(--ink,#FAFAFA);font:inherit;font-size:24px;line-height:1;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
:where(.fl-range){flex:1;min-inline-size:0;block-size:44px;margin:0;accent-color:var(--accent,#FFB23E)}
:where(.fl-out){flex:1;text-align:center}
:where(.fl-zoom){min-block-size:44px;padding-inline:14px;border-radius:12px;border:1px solid var(--line,#27272A);background:var(--bg2,#0E0E11);color:var(--ink,#FAFAFA);font:inherit;cursor:pointer;margin-inline-start:auto}
:where(.fl-sheet-note){margin-block:0 6px}
:where(.fl-zooms){display:flex;flex-wrap:wrap;gap:8px;margin-block:4px 8px}
:where(.fl-zooms) .fl-zoom{margin-inline-start:0}
:where(.fl-tiles){display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;margin-block-end:4px}
:where(.fl-tiles-t){font-size:15px;margin-block:10px 6px}
:where(.fl-tile){display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-block-size:64px;padding:8px 6px;border-radius:12px;border:1px solid var(--line,#27272A);background:var(--bg2,#0E0E11);color:var(--ink,#FAFAFA);font:inherit;text-align:center;cursor:pointer;touch-action:manipulation}
:where(.fl-tile-l){font-weight:600;font-size:15px;line-height:1.2}
:where(.fl-tile-n){font-size:12px;line-height:1.3;color:var(--muted,#A1A1AA);text-align:center}   /* whole: no line clamp (it cut names) */
:where(.fl-tile[data-nolabel]) .fl-tile-l{display:none}
:where(.fl-tile[data-nolabel]) .fl-tile-n{font-size:14px;font-weight:600;color:var(--ink,#FAFAFA)}
:where(.fl-tile-s){font-size:12px;color:var(--muted,#A1A1AA)}
:where(.fl-tile[aria-pressed="true"]){border-color:var(--accent,#FFB23E);box-shadow:inset 0 0 0 1px var(--accent,#FFB23E)}
:where(.fl-tile[data-lit]) .fl-tile-l{color:var(--accent,#FFB23E)}
:where(.fl-tile[data-out]){border-color:#e5484d;background:#2a1214}
:where(.fl-tile[data-out]) .fl-tile-s{color:#ff9a9e}
:where(.fl-tile[data-off]){border-style:dashed;background:none}
:where(.fl-tile[data-down]){background:var(--panel,#27272A)}
:where(.fl-tile:focus-visible){outline:2px solid var(--accent,#FFB23E);outline-offset:2px}
:where(.fl-push){margin-block-start:8px;min-inline-size:min(100%,240px);text-align:center}
:where(.fl-push) small{color:inherit;opacity:.8}
:where(.fl-joy){margin-block-start:10px}
:where(.fl-joy[data-off]){opacity:.45;cursor:not-allowed}
:where(.fl-hint2){display:grid}
:where(.fl-sec:has(.fl-joy)) .fl-state{min-block-size:3.6em}
:where(.fl-hint2)>span{grid-area:1/1}
:where(.fl-hint2)>span[data-off]{visibility:hidden}
:where(.fl-pad){position:relative;inline-size:min(260px,70vw);aspect-ratio:1;margin-inline:auto;border:1px solid var(--line,#27272A);border-radius:16px;background:var(--bg2,#0E0E11);touch-action:none;cursor:crosshair}
:where(.fl-pad)::before,:where(.fl-pad)::after{content:"";position:absolute;background:var(--line,#27272A)}
:where(.fl-pad)::before{inset-inline:0;inset-block-start:50%;block-size:1px}
:where(.fl-pad)::after{inset-block:0;inset-inline-start:50%;inline-size:1px}
:where(.fl-dot){position:absolute;inset-inline-start:50%;inset-block-start:50%;inline-size:36px;block-size:36px;margin:-18px;border-radius:50%;background:var(--accent,#FFB23E);pointer-events:none;z-index:1}
:where(.fl-hint){margin:6px 0 0;color:var(--muted,#A1A1AA);font-size:14px}
:where(.fl-toast){position:fixed;z-index:50;pointer-events:none;inset-inline:16px;inset-block-end:calc(16px + env(safe-area-inset-bottom));margin-inline:auto;inline-size:fit-content;max-inline-size:calc(100% - 32px);padding:10px 16px;border-radius:12px;background:var(--panel2,#18181B);border:1px solid var(--line,#27272A);color:var(--ink,#FAFAFA)}
:where(.fl-toast:not([data-on])){display:none}`;
function ensureCss() {
  if (document.getElementById("fl-ui-css")) return;
  const s = document.createElement("style");
  s.id = "fl-ui-css";
  s.textContent = CSS;
  document.head.append(s);
}
let uid = 0;
const STICK_MS = 120;   // UI: a held joystick pad moves the map pointer one step (or two) this often
const now = () => (typeof performance !== "undefined" ? performance.now() : 0);

// a button held down (a key, a spring position): down() once on press, up() once on release, from the pointer or the keyboard;
// a click with no press before it (a screen reader's activation) is a short press. Returns end(): releases a held press.
function holdButton(b, down, up) {
  let held = false, at = -1e9;   // at: the last press or release, so the click that follows a real press does not press again
  const start = () => { if (held) return; held = true; at = now(); b.dataset.down = ""; down(); };
  const end = () => { if (!held) return; held = false; at = now(); delete b.dataset.down; up(); };
  b.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button > 0) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} start(); });
  b.addEventListener("pointerup", end);
  b.addEventListener("pointercancel", end);
  b.addEventListener("lostpointercapture", end);
  b.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) start(); } });
  b.addEventListener("keyup", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); end(); } });
  b.addEventListener("blur", end);
  b.addEventListener("click", (e) => { e.preventDefault(); if (!held && now() - at > 600) { start(); end(); } });
  b.addEventListener("contextmenu", (e) => e.preventDefault());
  return end;
}
// a − / + button: one step at once, then repeats while held (400 ms, then every 80 ms); a keyboard or screen-reader click is one step
function repeatButton(b, fn) {
  let t1 = 0, t2 = 0, at = -1e9, on = false;   // at: the last pointer press or release (the click after it is not one more step)
  const stop = () => { clearTimeout(t1); clearInterval(t2); t1 = t2 = 0; delete b.dataset.down; if (on) { on = false; at = now(); } };
  b.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button > 0) return;
    e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch {}
    stop(); on = true; at = now(); b.dataset.down = ""; fn();
    t1 = setTimeout(() => { t2 = setInterval(fn, 80); }, 400);
  });
  b.addEventListener("pointerup", stop);
  b.addEventListener("pointercancel", stop);
  b.addEventListener("lostpointercapture", stop);
  b.addEventListener("click", (e) => { e.preventDefault(); if (now() - at > 600) fn(); });
  b.addEventListener("contextmenu", (e) => e.preventDefault());
  return stop;
}
const mk = (tag, cls, attrs = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

export function createUI(opts = {}) {
  if (typeof document === "undefined") throw new Error("ui: createUI needs a document");
  const ROWS = controlsList(opts.controls), byId = new Map(ROWS.map((c) => [c.id, c])), GROUPS = groupsOf(opts.controls);
  const HS = Object.fromEntries(hotspotList(opts.hotspots).map((h) => [h.id, h]));
  const FACTS = opts.facts || {}, VALS = opts.values || null;
  const CB_ROWS = (opts.controls && !Array.isArray(opts.controls) && Array.isArray(opts.controls.cb_rows)) ? opts.controls.cb_rows : [];
  if (opts.avionics) setAvionics(opts.avionics);
  const root = opts.root || document.body;
  ensureCss();
  const host = mk("div", "fl-ui", { dir: "rtl", lang: "ar" });
  const cardTitle = `fl-card-t-${++uid}`, sheetTitle = `fl-sheet-t-${uid}`;
  host.innerHTML = `<section class="fl-card" hidden aria-live="polite" aria-labelledby="${cardTitle}"></section><div class="fl-sheet" role="dialog" aria-modal="false" aria-labelledby="${sheetTitle}" hidden></div><div class="fl-toast" role="status" aria-live="polite"></div>`;
  root.append(host);
  const cardEl = host.querySelector(".fl-card"), sheetEl = host.querySelector(".fl-sheet"), toastEl = host.querySelector(".fl-toast");
  // opts.cardRoot: the card lives there (its own .fl-ui host), out of the scene, so that it never covers a hit button (decision ق57)
  const dock = opts.cardRoot ? mk("div", "fl-ui fl-ui-dock", { dir: "rtl", lang: "ar" }) : null;
  if (dock) { dock.append(cardEl); opts.cardRoot.append(dock); }
  const sheetDock = opts.sheetRoot ? mk("div", "fl-ui fl-ui-dock fl-sheet-dock", { dir: "rtl", lang: "ar" }) : null;
  if (sheetDock) { sheetDock.append(sheetEl); opts.sheetRoot.append(sheetDock); }
  // opts.toastRoot: the toast stands in the page's own column of words over the scene, so that it never lies over another one
  if (opts.toastRoot) opts.toastRoot.append(toastEl);
  let lastSys = opts.sys || null, cardId = null, cardSig = "", S = null, toastT = 0, dead = false;
  // opts.extra(c, sys) -> HTML added under an element's card and refreshed with it (the MFD checklists' Arabic panel, chk_panel.js)
  let extraSig = "";
  const extraOf = (c) => { try { return typeof opts.extra === "function" ? String(opts.extra(c, lastSys) || "") : ""; } catch { return ""; } };

  // ---- click sound and vibration
  let ac = null, buf = null, muted = !!opts.muted;
  function unlock() {
    if (muted || ac) return;
    try { const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (AC) ac = new AC(); } catch { ac = null; }
  }
  const onGesture = () => { unlock(); if (ac && ac.state === "suspended") ac.resume().catch(() => {}); };
  document.addEventListener("pointerdown", onGesture, true);
  document.addEventListener("keydown", onGesture, true);
  function feedback() {
    try { const ua = navigator.userActivation; if (!ua || ua.hasBeenActive) navigator.vibrate?.(10); } catch {}
    if (muted || !ac) return;
    try {
      if (ac.state === "suspended") ac.resume().catch(() => {});
      if (!buf) {   // 20 ms of decaying noise through a band-pass: a dry switch click
        const n = Math.max(1, Math.floor(ac.sampleRate * 0.02));
        buf = ac.createBuffer(1, n, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n / 6));
      }
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = buf; f.type = "bandpass"; f.frequency.value = 2400; f.Q.value = 1.2; g.gain.value = 0.3;
      src.connect(f); f.connect(g); g.connect(ac.destination);
      src.start();
    } catch {}
  }

  // ---- card
  function card(id, sys) {
    if (dead) return null;
    const c = byId.get(id);
    if (!c) { closeCard(); return null; }
    if (sys) lastSys = sys;
    cardId = id;
    extraSig = extraOf(c);
    cardEl.innerHTML = cardHTML(c, { hotspot: HS[c.hotspot] || null, sys: lastSys, facts: FACTS, values: VALS, control: typeof opts.onControl === "function" && c.type !== "display", titleId: cardTitle })
      + `<div class="fl-extra" data-extra${extraSig ? "" : " hidden"}>${extraSig}</div>`;
    cardEl.dataset.id = id;
    cardEl.hidden = false;
    cardSig = stateText(stateOf(c, lastSys));
    return cardEl;
  }
  function closeCard() {
    if (cardId == null && cardEl.hidden) return;
    cardId = null; cardSig = "";
    cardEl.hidden = true; cardEl.innerHTML = ""; delete cardEl.dataset.id;
    try { opts.onCardClose?.(); } catch {}
  }
  cardEl.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeCard();
    else if (e.target.closest("[data-control]") && cardId != null) opts.onControl?.(cardId);
  });

  // ---- sheet
  // a knob's push (positions.push): one big button that says what the push does (pushInfo), held while the finger, the mouse or the
  // key stays down (sys.press, then sys.release when let go), pressed-looking while what it switches is on
  function pushButton(c, act, sysOf, sec, ends, refreshers) {
    const id = c.id, b = mk("button", "fl-big fl-push", { type: "button" });
    b.dataset.push = pushOf(c);
    let sig = "";
    const draw = () => {
      const p = pushInfo(c, sysOf()) || { ar: "", latin: "", on: null, hint: "" }, s = JSON.stringify(p);
      if (s === sig) return;
      sig = s;
      b.innerHTML = `<span>اضغطه: ${bidi(p.ar)}</span>${p.latin ? `<bdi dir="ltr">${esc(p.latin)}</bdi>` : ""}${p.hint ? `<small>${bidi(p.hint)}</small>` : ""}`;
      if (p.on === null) b.removeAttribute("aria-pressed"); else b.setAttribute("aria-pressed", String(p.on));
    };
    ends.push(holdButton(b, () => act.press(id), () => act.release(id)));
    refreshers.push(draw);
    draw();
    sec.append(b);
  }
  // a map joystick's pan: a 2-D pad. While PAN is on, holding the finger off the centre moves the map pointer that way, a step every
  // STICK_MS (two steps when pushed past three quarters of the way out); the arrow keys move it one step. Off without PAN.
  function stickPad(c, act, sysOf, sec, ends, refreshers) {
    const id = c.id;
    const pad = mk("div", "fl-pad fl-joy", { tabindex: "0", role: "group", dir: "ltr", "aria-label": `حرّك مؤشر الخريطة: ${c.name_ar}` });
    const dot = mk("div", "fl-dot", { "aria-hidden": "true" });
    pad.append(dot);
    // its two hints (PAN on, PAN off) stand in one place, the longer keeps the room: a push must not move the sheet under the finger
    const hint = mk("p", "fl-hint fl-hint2"), hintOn = mk("span", ""), hintOff = mk("span", "");
    hint.append(hintOn, hintOff);
    hintOn.innerHTML = bidi("اسحب نحو الجهة التي تريد أن يتحرك إليها مؤشر الخريطة، وكلما أبعدت إصبعك عن الوسط أسرع. وتعمل الأسهم في لوحة المفاتيح.");
    let nx = 0, ny = 0, ptr = null, timer = 0, hintSig = "", box = null;   // box: the pad as it was pressed (see the yoke's pad below)
    const panning = () => { const m = stickMap(c, sysOf()); return !!(m && m.pan); };
    const tick = () => { const d = [Math.round(nx * 2), Math.round(ny * 2)]; if ((d[0] || d[1]) && panning()) act.move(id, d); };
    const stop = () => { clearInterval(timer); timer = 0; };
    const at = (e) => { const r = box || pad.getBoundingClientRect(); nx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width / 2))); ny = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height / 2))); dotAt(); };
    const dotAt = () => { const r = pad.clientWidth / 2 - 18; dot.style.transform = `translate(${(nx * r).toFixed(1)}px,${(ny * r).toFixed(1)}px)`; };
    const centre = () => { nx = 0; ny = 0; stop(); dotAt(); };
    pad.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button > 0) return;
      e.preventDefault(); ptr = e.pointerId; box = pad.getBoundingClientRect(); try { pad.setPointerCapture(ptr); } catch {}
      at(e); stop(); tick(); timer = setInterval(tick, STICK_MS);
    });
    pad.addEventListener("pointermove", (e) => { if (ptr === e.pointerId) at(e); });
    const up = (e) => { if (ptr !== e.pointerId) return; ptr = null; centre(); };
    pad.addEventListener("pointerup", up);
    pad.addEventListener("pointercancel", up);
    pad.addEventListener("lostpointercapture", up);
    const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    pad.addEventListener("keydown", (e) => { const k = KEYS[e.key]; if (!k) return; e.preventDefault(); if (panning()) act.move(id, k); });
    pad.addEventListener("blur", () => { if (ptr == null) centre(); });
    ends.push(() => { ptr = null; centre(); });
    refreshers.push(() => {
      const on = panning(), p = pushInfo(c, sysOf());
      if (on !== !pad.hasAttribute("data-off")) { if (on) delete pad.dataset.off; else pad.dataset.off = ""; pad.setAttribute("aria-disabled", String(!on)); }
      const t = p && p.hint ? p.hint : "اضغط زر التحريك أعلاه أولاً لتظهر علامة المؤشر على الخريطة، ثم اسحب هنا.";
      if (t !== hintSig) { hintSig = t; hintOff.innerHTML = bidi(t); }
      hintOn.toggleAttribute("data-off", !on); hintOff.toggleAttribute("data-off", on);
    });
    sec.append(pad, hint);
  }
  // the tiles of a sheet: one section holding a grid per breaker bus (its label from cb_rows) or one grid for the rest. A key tile
  // holds while pressed (press / release); a two-way switch tile goes to its other position. Each tile shows its live state.
  function tilesSection(cs, act, sysOf) {
    const sec = mk("section", "fl-sec fl-tiles-sec");
    sec.dataset.id = "tiles";
    const ends = [], refreshers = [];
    // breakers under their bus row (as on the panel); in a sheet that mixes them with other keys, those under «أزرار ومفاتيح»
    const byBus = [...new Set(cs.map((c) => c.bus || null))], heads = byBus.some(Boolean);
    for (const bus of byBus) {
      const row = bus ? CB_ROWS.find((r) => r.bus === bus) : null;
      if (heads) { const h = mk("h3", "fl-sec-t fl-tiles-t"); h.innerHTML = !bus ? "أزرار ومفاتيح" : row ? `${bidi(row.label_ar)} <span aria-hidden="true">·</span> <bdi dir="ltr">${esc(row.label)}</bdi>` : `<bdi dir="ltr">${esc(bus)}</bdi>`; sec.append(h); }
      const grid = mk("div", "fl-tiles", { role: "group", "aria-label": row ? row.label_ar : "أزرار ومفاتيح" });
      for (const c of cs.filter((x) => (x.bus || null) === bus)) {
        const id = c.id, kind = sheetKind(c), b = mk("button", "fl-tile", { type: "button" });
        b.dataset.id = id;
        b.innerHTML = `<bdi dir="ltr" class="fl-tile-l"></bdi><span class="fl-tile-n"></span><small class="fl-tile-s"></small>`;
        const lEl = b.querySelector(".fl-tile-l"), nEl = b.querySelector(".fl-tile-n"), sEl = b.querySelector(".fl-tile-s");
        // the bus is in the heading, and a Latin name in brackets is the legend above it (step L1c: shorter names, never cut)
        nEl.innerHTML = bidi(String(c.name_ar || "").replace(bus ? /\s*\([^)]*\)\s*$/ : /\s*\([^)\u0600-\u06FF]*\)\s*$/, ""));
        const cur = () => { const s = sysOf(); return s && s.sw && c.state_key ? s.sw[c.state_key] : c.default; };
        if (kind === "press") ends.push(holdButton(b, () => act.press(id), () => act.release(id)));
        else b.addEventListener("click", () => { const v = cur(), next = c.positions.find((p) => p !== v) ?? c.positions[0]; act.set(id, next, true); });
        let sig = "";
        refreshers.push(() => {
          const sys = sysOf(), out = (sys && sys.out) || {}, v = cur();
          const legend = tileLegend(c, sys), need = out.pwr ? needsPower(c, out) : null, off = !!(need && !need.on);
          let st = "", on = null, lit = false;
          if (kind === "positions") { st = String(v); on = c.positions.includes("ON") ? v === "ON" : null; }
          else if (c.value !== undefined) { on = v === c.value; st = on ? "مختار" : ""; }
          else { lit = !!(out.lamps && out.lamps[id]); st = lit ? "مضاء" : ""; }
          if (off) st = st ? `${st} · ${CUT_AR}` : CUT_AR;
          const k = [legend, st, on, lit, off, String(v)].join("|");
          if (k === sig) return;
          sig = k;
          lEl.textContent = legend || "";
          if (legend) delete b.dataset.nolabel; else b.dataset.nolabel = "";
          sEl.innerHTML = bidi(st);
          if (on === null) b.removeAttribute("aria-pressed"); else b.setAttribute("aria-pressed", String(on));
          if (lit) b.dataset.lit = ""; else delete b.dataset.lit;
          if (off) b.dataset.off = ""; else delete b.dataset.off;
          if (kind === "positions" && c.positions.includes("OUT") && v === "OUT") b.dataset.out = ""; else delete b.dataset.out;
          b.setAttribute("aria-label", `${c.name_ar}${legend ? ` · ${legend}` : ""}${kind === "positions" ? `: ${posWord(c, v) || v}` : st ? `: ${st}` : ""}`);
        });
        grid.append(b);
      }
      sec.append(grid);
    }
    const refresh = () => { for (const f of refreshers) try { f(); } catch {} };
    refresh();
    return { el: sec, refresh, cleanup() { for (const f of ends) try { f(); } catch {} } };
  }
  // the manual electric trim as one switch (decision ق52): its two halves are two elements (ap.met_l / ap.met_r) and the trim moves
  // only while both are pushed the same way (CRG p117), so a sheet holding both gets one control first: «nose down» / «nose up» hold
  // BOTH halves while pressed and let both go on release. The halves keep their own sections (one alone does nothing: that is real).
  function metSection(a, b, act, sysOf) {
    const sec = mk("section", "fl-sec fl-met");
    sec.dataset.id = "met";
    sec.innerHTML = `<h3 class="fl-sec-t">مفتاح التريم الكهربائي: النصفان معاً</h3><p class="fl-state" data-state></p>`;
    const stateEl = sec.querySelector("[data-state]"), ends = [];
    const row = mk("div", "fl-pos", { role: "group", "aria-label": "مفتاح التريم الكهربائي" });
    for (const [pos, ar] of [["NOSE DN", "المقدمة لتحت"], ["NOSE UP", "المقدمة لفوق"]]) {
      const btn = mk("button", "fl-big fl-met-b", { type: "button" });
      btn.dataset.met = pos;
      btn.innerHTML = `<span>${esc(ar)}</span><bdi dir="ltr">${esc(pos)}</bdi><small>اضغط مطوّلاً: النصفان معاً</small>`;
      ends.push(holdButton(btn, () => { act.set(a.id, pos); act.set(b.id, pos, true); }, () => { act.release(a.id); act.release(b.id); }));
      row.append(btn);
    }
    const hint = mk("p", "fl-hint");
    hint.innerHTML = bidi("التريم يتحرك فقط والنصفان مدفوعان سوية بنفس الاتجاه، ونصف واحد وحده لا يحرك شيئاً. استعماله يفصل الطيار الآلي، وزر AP/TRIM DISC المضغوط يقطعه.");
    sec.append(row, hint);
    let sig = "";
    const refresh = () => {
      const sys = sysOf(), out = (sys && sys.out) || {}, pw = out.pwr || {}, parts = [];
      const add = (ar, latin = "") => parts.push({ ar, latin });
      const t = Number(out.trim);
      if (Number.isFinite(t)) add("عجلة التريم", spct(t));
      const cmd = Number(out.ap && out.ap.trim_cmd) || 0;
      if (cmd) add(cmd > 0 ? "يتحرك الآن: المقدمة لفوق" : "يتحرك الآن: المقدمة لتحت");
      if (pw.ap === false) add(NO_PWR_UNIT, "AUTO PILOT");
      const txt = stateText(parts);
      if (txt !== sig) { sig = txt; stateEl.innerHTML = stateHTML(parts); }
    };
    refresh();
    return { el: sec, refresh, cleanup() { for (const f of ends) try { f(); } catch {} } };
  }
  function section(c, act, pick, sysOf) {
    const sec = mk("section", "fl-sec");
    sec.dataset.id = c.id;
    if (pick) {
      const b = mk("button", "fl-big fl-pick", { type: "button" }), id = c.id;
      b.innerHTML = `<span>${bidi(c.name_ar)}</span>${c.name_en ? `<small dir="ltr" lang="en">${esc(c.name_en)}</small>` : ""}`;
      b.addEventListener("click", () => { feedback(); const p = pick; closeSheet(); p(id); });
      sec.append(b);
      return { el: sec, refresh() {}, cleanup() {} };
    }
    sec.innerHTML = `<h3 class="fl-sec-t">${bidi(c.name_ar)}</h3><p class="fl-state" data-state>${stateHTML(stateOf(c, sysOf()))}</p>`;
    const stateEl = sec.querySelector("[data-state]");
    let sig = "";
    const ends = [], refreshers = [];
    const kind = sheetKind(c), id = c.id, cur = () => { const s = sysOf(); return s && s.sw && c.state_key ? s.sw[c.state_key] : c.default; };
    if (kind === "positions" || kind === "detents") {
      const row = mk("div", "fl-pos", { role: "group", "aria-label": c.name_ar }), spr = springs(c), btns = [];
      for (const p of c.positions) {
        const b = mk("button", "fl-big", { type: "button", "aria-pressed": "false" });
        const word = kind === "detents" ? "" : posWord(c, p);
        b.innerHTML = `<bdi dir="ltr">${esc(kind === "detents" ? `${p}°` : p)}</bdi>${word ? `<span>${esc(word)}</span>` : ""}${spr.includes(p) ? "<small>اضغط مطوّلاً</small>" : ""}`;
        if (spr.includes(p)) ends.push(holdButton(b, () => act.set(id, p), () => act.release(id)));
        else b.addEventListener("click", () => act.set(id, p, true));
        btns.push([b, p]);
        row.append(b);
      }
      refreshers.push(() => { const v = cur(); for (const [b, p] of btns) { const on = String(v === p || (typeof p === "number" && Number(v) === p)); if (b.getAttribute("aria-pressed") !== on) b.setAttribute("aria-pressed", on); } });
      sec.append(row);
    } else if (kind === "press") {
      const b = mk("button", "fl-big fl-press", { type: "button" });
      const n = softkeyNumber(c);
      const label = () => {
        if (c.value !== undefined) return `<span>اختر</span><bdi dir="ltr">${esc(c.value)}</bdi>`;
        if (n) { const scr = softkeyScreen(c), l = softkeyLabel(n, sysOf(), scr); return l ? `<span>اضغط</span><bdi dir="ltr">${esc(l)}</bdi>` : `<span>مفتاح شاشة <bdi dir="ltr">${scr === "mfd" ? `MFD ${n}` : n}</bdi></span>`; }
        return "<span>اضغط</span>";
      };
      let lab = label();
      b.innerHTML = lab;
      if (c.value !== undefined) b.setAttribute("aria-pressed", "false");
      ends.push(holdButton(b, () => act.press(id), () => act.release(id)));
      refreshers.push(() => {
        const s = sysOf(), l = label();
        if (l !== lab) { lab = l; b.innerHTML = l; }
        if (c.value !== undefined) { const on = String(cur() === c.value); if (b.getAttribute("aria-pressed") !== on) b.setAttribute("aria-pressed", on); }
        const lit = !!(s && s.out && s.out.lamps && s.out.lamps[id]);
        if (lit !== b.hasAttribute("data-lit")) { if (lit) b.dataset.lit = ""; else delete b.dataset.lit; }
      });
      sec.append(b);
    } else if (kind === "slider") {
      const { min, max, step } = c.positions;
      const row = mk("div", "fl-row");
      const minus = mk("button", "fl-step", { type: "button", "aria-label": `أنقص: ${c.name_ar}` }), plus = mk("button", "fl-step", { type: "button", "aria-label": `زِد: ${c.name_ar}` });
      minus.textContent = "−"; plus.textContent = "+";
      const r = mk("input", "fl-range", { type: "range", min: String(min), max: String(max), step: String(step || 0.01), "aria-label": c.name_ar });
      r.value = String(Number(cur()) || 0);
      let dragging = false;
      r.addEventListener("pointerdown", () => { dragging = true; });
      for (const ev of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) r.addEventListener(ev, () => { dragging = false; });
      r.addEventListener("input", () => act.set(id, Number(r.value)));
      r.addEventListener("change", () => feedback());
      ends.push(repeatButton(minus, () => act.turn(id, -1, true)), repeatButton(plus, () => act.turn(id, 1, true)));
      refreshers.push(() => { const v = String(Number(cur()) || 0); if (!dragging && r.value !== v) r.value = v; const t = stateText(stateOf(c, sysOf())); if (r.getAttribute("aria-valuetext") !== t) r.setAttribute("aria-valuetext", t); });
      row.append(minus, r, plus);
      sec.append(row);
      if (pushOf(c)) pushButton(c, act, sysOf, sec, ends, refreshers);
    } else if (kind === "encoder") {
      const stick = isStick(c);
      const row = mk("div", "fl-row");
      const minus = mk("button", "fl-step", { type: "button", "aria-label": stick ? `مدى أصغر: ${c.name_ar}` : `أدِره للخلف: ${c.name_ar}` }), plus = mk("button", "fl-step", { type: "button", "aria-label": stick ? `مدى أكبر: ${c.name_ar}` : `أدِره للأمام: ${c.name_ar}` });
      minus.textContent = "−"; plus.textContent = "+";
      const o = mk("output", "fl-out", { "aria-live": "off" });
      const val = () => {
        if (stick) return stickRange(stickMap(c, sysOf()));
        const d = stateOf(c, sysOf()).filter((p) => p.latin); return d.length ? d[d.length - 1].latin : "";
      };
      o.innerHTML = `${stick ? '<span class="fl-k">المدى</span> ' : ""}<bdi dir="ltr">${esc(val())}</bdi>`;
      ends.push(repeatButton(minus, () => act.turn(id, -1, true)), repeatButton(plus, () => act.turn(id, 1, true)));
      refreshers.push(() => { const t = esc(val()), bd = o.querySelector("bdi"); if (bd && bd.innerHTML !== t) bd.innerHTML = t; });
      row.append(minus, o, plus);
      sec.append(row);
      if (pushOf(c)) pushButton(c, act, sysOf, sec, ends, refreshers);
      if (stick) stickPad(c, act, sysOf, sec, ends, refreshers);
    } else if (kind === "pad") {
      const axes = c.positions.axes, yoke = axes[0] === "pitch";
      const pad = mk("div", "fl-pad", { tabindex: "0", role: "group", dir: "ltr", "aria-label": c.name_ar });
      const dot = mk("div", "fl-dot", { "aria-hidden": "true" });
      pad.append(dot);
      const hint = mk("p", "fl-hint");
      hint.textContent = yoke
        ? "اسحب: للأعلى دفع المقود (المقدمة لتحت)، للأسفل سحبه نحوك (المقدمة لفوق)، يميناً ويساراً للميلان. يرجع للوسط حين تتركه، وتعمل الأسهم في لوحة المفاتيح."
        : "اسحب يميناً ويساراً للدفّة، وللأسفل لضغط الفرامل بالقدمين. يرجع للوسط حين تتركه، وتعمل الأسهم في لوحة المفاتيح.";
      let nx = 0, ny = 0, bl = 0, br = 0, ptr = null;
      // the pad is measured once, at the press: when the sheet moves under a held finger (the badge of a slow page comes up above it,
      // about 30 px), the yoke must not move with it (ق192)
      let box = null;
      const send = () => {
        if (yoke) act.set(id, [ny, nx]);   // pitch +1 = wheel pulled (nose up, like the trim's +1), roll +1 = right
        else { const b = Math.max(0, ny); act.set(id, [nx, Math.max(b, bl), Math.max(b, br)]); }
      };
      const at = (e) => { const r = box || pad.getBoundingClientRect(); nx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width / 2))); ny = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height / 2))); send(); };
      const centre = () => { nx = 0; ny = 0; send(); };
      pad.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button > 0) return; e.preventDefault(); ptr = e.pointerId; box = pad.getBoundingClientRect(); try { pad.setPointerCapture(ptr); } catch {} at(e); });
      pad.addEventListener("pointermove", (e) => { if (ptr === e.pointerId) at(e); });
      const up = (e) => { if (ptr !== e.pointerId) return; ptr = null; centre(); };
      pad.addEventListener("pointerup", up);
      pad.addEventListener("pointercancel", up);
      const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      pad.addEventListener("keydown", (e) => { const k = KEYS[e.key]; if (!k) return; e.preventDefault(); nx = Math.max(-1, Math.min(1, nx + k[0] * 0.1)); ny = Math.max(-1, Math.min(1, ny + k[1] * 0.1)); send(); });
      pad.addEventListener("keyup", (e) => { if (KEYS[e.key]) centre(); });
      pad.addEventListener("blur", () => { if (nx || ny) centre(); });
      sec.append(pad, hint);
      ends.push(() => { if (ptr != null || nx || ny || bl || br) { ptr = null; nx = ny = bl = br = 0; send(); } });
      if (!yoke) {
        const row = mk("div", "fl-pos");
        for (const [side, word] of [["l", "الفرامل اليسرى"], ["r", "الفرامل اليمنى"]]) {
          const b = mk("button", "fl-big", { type: "button" });
          b.innerHTML = `<span>${word}</span><small>اضغط مطوّلاً</small>`;
          ends.push(holdButton(b, () => { if (side === "l") bl = 1; else br = 1; send(); }, () => { if (side === "l") bl = 0; else br = 0; send(); }));
          row.append(b);
        }
        sec.append(row);
      }
      refreshers.push(() => {
        const v = cur(), a = Array.isArray(v) ? v : [];
        const x = yoke ? Number(a[1]) || 0 : Number(a[0]) || 0, y = yoke ? Number(a[0]) || 0 : Math.max(Number(a[1]) || 0, Number(a[2]) || 0);
        const r = pad.clientWidth / 2 - 18;
        dot.style.transform = `translate(${(x * r).toFixed(1)}px,${(y * r).toFixed(1)}px)`;
      });
    }
    refreshers.push(() => { const parts = stateOf(c, sysOf()), t = stateText(parts); if (t !== sig) { sig = t; stateEl.innerHTML = stateHTML(parts); } });
    const refresh = () => { for (const f of refreshers) try { f(); } catch {} };
    refresh();
    return { el: sec, refresh, cleanup() { for (const f of ends) try { f(); } catch {} } };
  }

  function sheet(ids, handlers = {}) {
    if (dead) return null;
    const list = (Array.isArray(ids) ? ids : [ids]).map((x) => byId.get(x)).filter(Boolean);
    if (!list.length) return null;
    const opener = handlers.returnFocus || (S ? S.opener : document.activeElement);
    closeSheet(true);
    if (handlers.sys) lastSys = handlers.sys;
    const sysOf = () => handlers.sys || lastSys;
    const after = (click) => { if (click) feedback(); if (S) for (const s of S.sections) s.refresh(); };
    const act = {
      set(id, v, click) { if (handlers.set) handlers.set(id, v); else sysOf()?.set(id, v); after(click); },
      press(id) { if (handlers.press) handlers.press(id); else sysOf()?.press(id); after(true); },
      release(id) { if (handlers.release) handlers.release(id); else sysOf()?.release(id); after(false); },
      turn(id, n, click) { if (handlers.turn) handlers.turn(id, n); else sysOf()?.turn(id, n); after(click); },
      move(id, d) { if (handlers.move) handlers.move(id, d); else sysOf()?.move(id, d); after(false); },
    };
    const g = list[0].group, same = list.every((c) => c.group && c.group === g);
    const title = handlers.title || (list.length === 1 ? list[0].name_ar : same && GROUPS[g] ? GROUPS[g] : "اختر العنصر");
    const zooms = zoomList(handlers);
    const zoomBtn = (z, i) => `<button type="button" class="fl-zoom" data-zoom="${i}"${z.ids ? ` data-zoom-ids="${esc(z.ids.join(" "))}"` : ""}>${bidi(z.label)}</button>`;
    sheetEl.innerHTML = `<div class="fl-sheet-head"><h2 class="fl-sheet-t" id="${sheetTitle}">${bidi(title)}</h2>${typeof handlers.about === "function" ? '<button type="button" class="fl-zoom" data-about>ما هذا؟</button>' : ""}${zooms.length === 1 ? zoomBtn(zooms[0], 0) : ""}<button type="button" class="fl-x" data-close aria-label="أغلق">×</button></div>${handlers.note ? `<p class="fl-hint fl-sheet-note">${bidi(handlers.note)}</p>` : ""}${zooms.length > 1 ? `<div class="fl-zooms">${zooms.map(zoomBtn).join("")}</div>` : ""}`;
    const pick = typeof handlers.pick === "function" ? handlers.pick : null;
    const choices = pick && Array.isArray(handlers.choices) ? handlers.choices.filter((ch) => ch && ch.key != null && ch.name_ar) : [];
    let sections;
    if (choices.length || pick) sections = (choices.length ? choices.map((ch) => ({ id: String(ch.key), name_ar: ch.name_ar, name_en: ch.name_en || "" })) : list).map((c) => section(c, act, pick, sysOf));
    else {
      // tiles for the keys and two-way switches of a dense sheet (in the place of the first of them), the combined MET control
      // before the first trim half, a section for everything else
      const tiles = list.length >= TILE_MIN ? list.filter(tileable) : [];
      const useTiles = tiles.length >= 3;
      const metA = list.find((c) => c.state_key === "ap.met_l"), metB = list.find((c) => c.state_key === "ap.met_r");
      sections = [];
      let tilesDone = false;
      for (const c of list) {
        if (metA && metB && (c === metA || c === metB) && !sections.some((x) => x.el.dataset.id === "met")) sections.push(metSection(metA, metB, act, sysOf));
        if (useTiles && tiles.includes(c)) { if (!tilesDone) { tilesDone = true; sections.push(tilesSection(tiles, act, sysOf)); } continue; }
        sections.push(section(c, act, null, sysOf));
      }
    }
    for (const s of sections) sheetEl.append(s.el);
    // a sheet of one element has its name in the head: not said twice in the small card over the scene
    if (sections.length === 1) { const h = sections[0].el.querySelector(".fl-sec-t"); if (h && h.textContent === sheetEl.querySelector(".fl-sheet-t").textContent) h.hidden = true; }
    sheetEl.hidden = false;
    sheetEl.dataset.ids = list.map((c) => c.id).join(" ");
    S = { ids: list.map((c) => c.id), handlers, sections, opener, armT: 0, zooms };
    placeToast();
    // a tap outside closes the sheet (armed after this event, so the tap that opened it does not)
    S.armT = setTimeout(() => { if (S) document.addEventListener("pointerdown", onDocDown, true); }, 0);
    const first = sheetEl.querySelector(".fl-sec button, .fl-sec input, .fl-sec [tabindex]") || sheetEl.querySelector("[data-close]");
    try { first?.focus({ preventScroll: true }); } catch {}
    return sheetEl;
  }
  function onDocDown(e) { if (S && !sheetEl.contains(e.target)) closeSheet(true); }
  // keepFocus: a tap outside (the focus goes where the user tapped) or a new sheet; else the focus goes back to the opener
  function closeSheet(keepFocus = false) {
    if (!S) return;
    const s = S;
    S = null;
    clearTimeout(s.armT);
    document.removeEventListener("pointerdown", onDocDown, true);
    for (const sec of s.sections) try { sec.cleanup(); } catch {}   // a key or spring still held is released
    sheetEl.hidden = true; sheetEl.innerHTML = ""; delete sheetEl.dataset.ids;
    placeToast();
    if (!keepFocus && s.opener && s.opener.isConnected && typeof s.opener.focus === "function") try { s.opener.focus({ preventScroll: true }); } catch {}
    try { s.handlers.onClose?.(); } catch {}
  }
  sheetEl.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeSheet();
    else if (e.target.closest("[data-about]") && S) { const f = S.handlers.about; feedback(); closeSheet(true); f(); }
    else if (e.target.closest("[data-zoom]") && S) {
      const z = S.zooms[Number(e.target.closest("[data-zoom]").dataset.zoom) || 0];
      if (!z) return;
      feedback(); closeSheet(true); z.fn();
    }
  });
  const onKey = (e) => {
    if (e.key !== "Escape") return;
    if (S) { e.preventDefault(); closeSheet(); }
    else if (cardId != null) closeCard();
  };
  document.addEventListener("keydown", onKey);

  function update(sys) {
    if (dead) return;
    if (sys) lastSys = sys;
    if (cardId != null) {
      const c = byId.get(cardId), parts = stateOf(c, lastSys), t = stateText(parts);
      if (t !== cardSig) { cardSig = t; const el = cardEl.querySelector("[data-state]"); if (el) el.innerHTML = stateHTML(parts); }
      const x = extraOf(c);
      if (x !== extraSig) { extraSig = x; const el = cardEl.querySelector("[data-extra]"); if (el) { el.innerHTML = x; el.hidden = !x; } }
    }
    if (S) for (const s of S.sections) s.refresh();
  }
  // the toast never covers an open sheet's controls: it sits just above the sheet (and taps go through it in any case). The sheet
  // is fixed to the bottom, so its layout height is the room it takes; getBoundingClientRect() would include the fl-up slide (a
  // transform: 100% down when the sheet opens with motion on), which put the toast over the sheet (review of B5). The observer
  // follows a sheet whose height changes while it is open (a section refreshed, the screen turned).
  function placeToast() {
    if (opts.toastRoot) return;
    let h = S && !sheetEl.hidden && !sheetDock ? sheetEl.offsetHeight : 0;   // a docked sheet is not under the toast
    // an open card docked at the foot of an upright screen: above it too (a card in the side column does not reach under the toast's middle)
    const r = cardEl.hidden ? null : cardEl.getBoundingClientRect();
    if (r && r.width > innerWidth * 0.6 && r.top > innerHeight * 0.3 && r.bottom > innerHeight - 90) h = Math.max(h, innerHeight - r.top);
    toastEl.style.insetBlockEnd = h > 0 ? `${Math.round(h + 8)}px` : "";
  }
  const sheetRO = typeof ResizeObserver === "function" ? new ResizeObserver(() => { if (!dead) placeToast(); }) : null;
  try { sheetRO?.observe(sheetEl); } catch {}
  function toast(text, ms = 2600) {
    if (dead) return;
    placeToast();
    const ltr = (t) => { const b = document.createElement("bdi"); b.dir = "ltr"; b.textContent = String(t ?? ""); return b; };
    const nodes = (Array.isArray(text) ? text : [text]).flatMap((p) => {
      if (p && typeof p === "object" && Array.isArray(p.ltr)) {
        const list = document.createElement("bdi"); list.dir = "ltr"; list.className = "fl-list";
        p.ltr.forEach((n, i) => { if (i) list.append(", "); list.append(ltr(n)); });
        return [list];
      }
      if (p && typeof p === "object") return [ltr(p.ltr)];
      return p == null || p === "" ? [] : [document.createTextNode(String(p))];
    });
    clearTimeout(toastT);
    if (!nodes.length) { delete toastEl.dataset.on; toastEl.textContent = ""; return; }
    toastEl.replaceChildren(...nodes);
    toastEl.dataset.on = "";
    toastT = setTimeout(() => { delete toastEl.dataset.on; toastEl.textContent = ""; }, ms);
  }

  return {
    card, closeCard, sheet, closeSheet: () => closeSheet(false), update, toast, feedback,
    setMuted(m) { muted = !!m; },
    suspend(off) { try { if (ac && off && ac.state === "running") ac.suspend(); else if (ac && !off && ac.state === "suspended") ac.resume(); } catch {} },
    get cardId() { return cardId; },
    get sheetIds() { return S ? S.ids.slice() : null; },
    el: host,
    destroy() {
      if (dead) return;
      closeSheet(true); closeCard();
      dead = true;
      clearTimeout(toastT);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onGesture, true);
      document.removeEventListener("keydown", onGesture, true);
      try { ac?.close(); } catch {}
      try { sheetRO?.disconnect(); } catch {}
      host.remove(); toastEl.remove(); dock?.remove(); sheetDock?.remove();
    },
  };
}
