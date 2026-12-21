// The radio card of the flight screen as HTML strings (Phase 6, M8; decision ق168): the field and the station to call with its
// frequency, the selected COM (its active frequency, its power), the tower open or closed (a towered field), the calls of this field
// (the next one marked), the chosen call's English radio phrase (dir="ltr", lang="en") and its Arabic meaning and why (the paid
// words of GET /api/cockpit/1 → modes.flight_radio, filled with sim/radio_calls.js slots), the hold-to-talk key (the cockpit's real
// PTT: main.js presses and releases "ptt"), the last call's result and the log of the last calls and answers.
// Pure: strings only (no DOM), every text escaped; Latin values (frequencies, runways, taxiways, the call sign) inside <bdi dir="ltr">.
//
// radioCardHTML({ info, texts, sel, next, slots, com, towerOpen, result }) → the card's inner HTML
// radioLogHTML(entries, texts) → the log's <li> items, newest first
// sayText(texts, kind, id, slots) → { en, ar } the filled phrase (null when the paid words are not here)
// WHY_AR[why] → the Arabic words of a call's result (UI)
import { CALLS, fill } from "../../../sim/radio_calls.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const LAT = /[A-Za-z0-9]/;
const nf = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
export const fmtMHz = (mhz) => (mhz != null && mhz !== "" && Number.isFinite(Number(mhz)) ? nf.format(Number(mhz)) : "—");   // null (nothing sent) is a dash, not 0.00
// UI words of the card (public: labels and results, not the radio phrases)
export const AR = {
  title: "الراديو", close: "إغلاق الراديو", call: "تنادي", com: "جهاز الإرسال", off: "بلا كهرباء", match: "على تردد المحطة", other: "على تردد آخر",
  tower: "البرج", open: "يعمل", closed: "مغلق", calls: "النداءات", next: "التالي", ptt: "اضغط مطوّلاً للإرسال", pttHint: "مفتاح الإرسال على المقود (PTT)",
  noText: "نص هذا النداء غير متاح الآن.", none: "لا مطار قريب.", log: "آخر النداءات", empty: "لا نداءات بعد.", you: "أنت", stn: "المحطة",
  heard: "سُمع", notHeard: "لم يُسمع", waiting: "ينتظر", meaning: "المعنى", why: "لماذا",
};
export const WHY_AR = {
  ok: "سمعتك المحطة.", no_power: "لا كهرباء في جهاز الإرسال: لم يخرج شيء.", no_tx: "لم يُرسل شيء: تأكد من اختيار جهاز الإرسال في لوحة الصوت.",
  no_call: "أرسلت بلا نداء: اختر النداء أولاً.", no_station: "لا محطة لهذا النداء هنا.", wrong_freq: "جهازك على تردد آخر: لم تسمعك المحطة.",
  short: "ضغطة قصيرة: أمسك مفتاح الإرسال طوال النداء.", sent: "المحطة ترد…", not_heard: "ردّت المحطة ولم تسمعها: جهازك على تردد آخر أو بلا كهرباء.",
};
// a slot value: Latin (a frequency, a runway, the call sign) in its own isolate
const val = (v) => (LAT.test(String(v)) ? `<bdi dir="ltr">${esc(v)}</bdi>` : esc(v));
// the template filled with escaped values: the Arabic text with its Latin values isolated, the English as plain escaped text
function fillHTML(tpl, slots, isolate) {
  const safe = Object.fromEntries(Object.entries(slots || {}).map(([k, v]) => [k, `\u0000${k}\u0000`]));
  const t = esc(fill(tpl, safe));
  return t.replace(/\u0000(\w+)\u0000/g, (m, k) => (isolate ? val(slots[k]) : esc(slots[k])));
}
export function sayText(texts, kind, id, slots) {
  const T = texts && texts[kind === "reply" ? "replies" : "calls"] && texts[kind === "reply" ? "replies" : "calls"][id];
  if (!T || typeof T.radio_tx_en !== "string" || !slots) return null;
  try { return { en: fill(T.radio_tx_en, slots.en || slots), ar: typeof T.radio_tx_ar === "string" && slots.ar ? fill(T.radio_tx_ar, slots.ar) : null }; } catch { return null; }
}
function sayHTML(texts, kind, id, slots) {
  const T = texts && texts[kind === "reply" ? "replies" : "calls"] && texts[kind === "reply" ? "replies" : "calls"][id];
  if (!T || typeof T.radio_tx_en !== "string" || !slots) return null;
  try {
    return {
      en: fillHTML(T.radio_tx_en, slots.en, false),
      ar: typeof T.radio_tx_ar === "string" && slots.ar ? fillHTML(T.radio_tx_ar, slots.ar, true) : "",
      why: typeof T.radio_why_ar === "string" ? esc(T.radio_why_ar) : "",
    };
  } catch { return null; }
}
export function radioCardHTML(o = {}) {
  const { info, texts, sel, next, slots, com, towerOpen = true, result } = o;
  const head = `<div class="fl-radio-head"><h3 id="flRadioT" tabindex="-1">${AR.title}</h3><button type="button" class="fl-ib" data-rclose aria-label="${AR.close}">×</button></div>`;
  if (!info || !info.apt) return `${head}<p class="fl-radio-st">${AR.none}</p>`;
  const st = sel && info.stations ? info.stations[CALLS[sel].to] : null;
  const stn = st || (info.kind === "towered" ? info.stations.gnd : info.stations.ctaf);
  const ok = com && com.powered && stn && Math.abs(Math.round(Number(com.act) * 1000) - Math.round(Number(stn.mhz) * 1000)) <= 2;
  const comLine = com
    ? `<p class="fl-radio-com" data-rcom="${!com.powered ? "off" : ok ? "ok" : "other"}">${AR.com} <bdi dir="ltr">${esc(com.name || "COM1")} ${fmtMHz(com.act)}</bdi>: ${!com.powered ? AR.off : ok ? AR.match : AR.other}</p>`
    : "";
  const tower = info.towered ? `<p class="fl-radio-twr">${AR.tower}: <button type="button" class="btn ghost" data-rtower aria-pressed="${towerOpen ? "true" : "false"}">${towerOpen ? AR.open : AR.closed}</button></p>` : "";
  const calls = (info.calls || []).map((id) => `<button type="button" class="btn ghost fl-radio-call" data-rcall="${esc(id)}" aria-pressed="${id === sel}"${id === next ? ' data-next=""' : ""}>${esc(CALLS[id].name_ar)}${id === next ? ` <span class="fl-radio-next">${AR.next}</span>` : ""}</button>`).join("");
  let say = "";
  if (sel) {
    const s = sayHTML(texts, "call", sel, slots);
    say = s
      ? `<p class="fl-radio-say" dir="ltr" lang="en">${s.en}</p>${s.ar ? `<p class="fl-radio-ar"><span class="fl-radio-k">${AR.meaning}:</span> ${s.ar}</p>` : ""}${s.why ? `<p class="fl-radio-why"><span class="fl-radio-k">${AR.why}:</span> ${s.why}</p>` : ""}`
      : `<p class="fl-radio-why">${AR.noText}</p>`;
  }
  return `${head}<p class="fl-radio-field">${esc(info.name_ar)} <bdi dir="ltr">${esc(info.apt)}</bdi> — ${AR.call}: ${stn ? `${esc(stn.name_ar)} <bdi dir="ltr">${fmtMHz(stn.mhz)}</bdi>` : "—"}</p>
${comLine}${tower}<div class="fl-radio-calls" role="group" aria-label="${AR.calls}">${calls}</div>${say}
<div class="fl-radio-tx"><button type="button" class="btn fl-radio-ptt" data-rptt aria-label="${AR.ptt}" title="${AR.pttHint}">${AR.ptt} <bdi dir="ltr">PTT</bdi></button>
<p class="fl-radio-st" data-rst role="status">${result ? esc(WHY_AR[result] || "") : ""}</p></div>`;
}
const clock = (t) => { const s = Math.max(0, Math.floor(t || 0)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
export function radioLogHTML(entries = [], texts = null) {
  if (!entries.length) return `<li class="fl-radio-li" data-empty="">${AR.empty}</li>`;
  return entries.slice().reverse().map((e) => {
    const kind = e.dir === "rx" ? "reply" : "call";
    const s = e.id ? sayHTML(texts, kind, e.id, { en: e.slots, ar: e.slots_ar }) : null;
    const who = e.dir === "rx" ? AR.stn : AR.you;
    const st = e.dir === "rx" ? (e.why === "sent" ? AR.waiting : e.heard ? AR.heard : AR.notHeard) : e.heard ? AR.heard : AR.notHeard;
    const words = s ? `<span class="fl-radio-li-en" dir="ltr" lang="en">${s.en}</span>` : e.id ? `<span>${esc((CALLS[e.id] || {}).name_ar || "")}</span>` : "";
    return `<li class="fl-radio-li" data-dir="${e.dir}" data-heard="${e.heard ? "1" : "0"}"><span class="fl-radio-li-h"><bdi dir="ltr">${clock(e.t)}</bdi> ${who} <bdi dir="ltr">${fmtMHz(e.mhz)}</bdi> · ${st}</span>${words}${!e.heard && e.why && e.why !== "sent" ? `<span class="fl-radio-li-why">${esc(WHY_AR[e.why] || "")}</span>` : ""}</li>`;
  }).join("");
}
