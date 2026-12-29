// The card at the end of a flight as HTML (docs/cockpit-restore-contract.md §6, decision ق264): free flight's «هبطت بأمان», the honest
// card of an unsafe landing, the crash. A mission's end is the debrief (mission_view.js), in the same shell (cardHTML below).
// Pure: no DOM, no clock, no storage. main.js puts the string in a dialog's box (endcard.css has the look) and gives the focus to its
// title. Node tests: tests/sim/endcard.test.mjs.
//
// endHTML({ kind, landing, times, saved, cause, detail, canGoOn, best, name, runway }) -> HTML
//   kind     "free" | "unsafe" | "crash". A "free" whose landing is not safe is not believed: it gives the unsafe card. The word
//            «بأمان» is written in one place, behind that test.
//   landing  what sim/landing.js returned. Read when there: cl_side "left" | "right" (as the pilot sees it), exc_kt, tail_deg
//   times    the flight's clock (sim/logbook.js createFlightTimer asOf(t)): { air_s | air_h, hobbs_h, landings }
//   saved    logbook.js record()'s answer, or { ok, text? }; null = nothing was written, nothing is said
//   cause, detail   freeflight.js crashInfo(ev): its words and its pieces
//   canGoOn  «كمّل الطيران» on an unsafe card or a crash too (the free card always has it)
//   best     the softest touch kept so far, ft/s (bestSinkOf(BOOK.read())); name: the mission the flight belongs to, plain text
//   runway   runwayOf(world, landing): the drawing's width and threshold; without it the drawing keeps to the aiming point
// Buttons: data-end="on" | "runway" | "again" | "log" | "cockpit".
// The words here are public UI labels; every number comes from `landing` and `times`, inside <bdi dir="ltr">. English: i18n_d.js.
import { esc, bidi, WARN_SVG } from "./ui.js";
import { partsHTML, FPM_PER_FPS } from "./freeflight.js";
import { notSavedText } from "./logbook.js";

const NF0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const NF1 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const FT_PER_M = 3.280839895;
const isNum = (x) => typeof x === "number" && Number.isFinite(x);
const ltr = (s) => `<bdi dir="ltr">${esc(s)}</bdi>`;
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
const line = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
const RING = '<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8"/>';
/** The marks of a judged row: they say the same as the word beside them, so they are hidden from the screen reader */
export const MARK = { ok: svg(RING + line("M7.8 12.4l3 3 5.4-6.2")), note: WARN_SVG, bad: svg(RING + line("M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8")), none: svg(RING + line("M8.5 12h7")) };

// ---- the shell both cards share: a head, a body that scrolls, the buttons always in sight at the foot
export const NOTE_AR = "الأرقام قيم تدريبية من اللعبة، وليست للتشغيل. اللعبة ما تقيس ميلان الأنف عن خط المدرج ولا الانجراف وقت اللمس.";
/** cardHTML({ kind, tone, id, title, sub, mark, body, foot, note }) -> the card. title, sub, body, foot are HTML; id: the title's;
 *  tone "warn": the mark in the head in amber */
export function cardHTML({ kind, tone = "", id, title, sub = "", mark = "", body = "", foot = "", note = true }) {
  return `<div class="fl-end" data-kind="${esc(kind)}"${tone ? ` data-tone="${esc(tone)}"` : ""}><header class="fl-end-h">${mark ? `<span class="fl-end-mk">${mark}</span>` : ""}<div><h2 id="${esc(id)}" tabindex="-1">${title}</h2>${sub ? `<p class="fl-end-sub">${sub}</p>` : ""}</div></header>
<div class="fl-end-b">${body}${note ? `<p class="fl-end-note">${NOTE_AR}</p>` : ""}</div>
<footer class="fl-end-f">${foot}</footer></div>`;
}
/** Whether the logbook took the flight, in a line; "" when nothing was to be written. stamp: the mission's stamp was earned */
export function savedHTML(saved) {
  if (!saved) return "";
  const said = saved.summary && saved.log ? notSavedText(saved) : saved.ok ? "" : saved.text || "تعذّر حفظ الرحلة في دفتر الطيار على هذا الجهاز.";
  const stamp = saved.stamp || (saved.entry && saved.entry.stamp);
  return said ? `<p class="fl-db-log fl-log-warn">${esc(said)}</p>` : `<p class="fl-db-log">كُتبت الرحلة في دفتر الطيار${stamp ? ' <span class="fl-log-stamp">مختومة: الطائرة مؤمّنة</span>' : ""}.</p>`;
}

// ---- what is asked for next time, by what went wrong (mission_view.js reads the same words for its own criteria)
export const ADVICE_AR = {
  off_runway: "ثبّت محور المدرج قدّامك من بداية الاقتراب، وإذا انحرفت عنه قريباً من الأرض ألغِ الهبوط واصعد.",
  hard: "قرب الأرض ارفع الأنف قليلاً قليلاً: إذا تأخرت ضربت العجلات، وإذا رفعته عالياً عن المدرج نزلت الطائرة فجأة.",
  excursion: "انظر إلى آخر المدرج، وصحّح بالدواسات بحركات صغيرة من أول لمسة حتى تتوقف. ومع الريح الجانبية أبقِ المقود مائلاً نحو الريح.",
  tail_strike: "ارفع الأنف بهدوء وبمقدار، ولا تسحب المقود زيادة حتى تطوّل الطيران فوق المدرج.",
};
const WHY_TITLE = { off_runway: "نزلت خارج المدرج", hard: "هبوط قاسٍ", excursion: "طلعت من المدرج بعد اللمس", tail_strike: "ضرب الذيل بالمدرج" };

// ---- numbers
const fpm = (fps) => ltr(`${NF0.format(Math.round(fps * FPM_PER_FPS))} ft/min`), fps1 = (fps) => ltr(`${NF1.format(fps)} ft/s`);
const ft = (x) => ltr(`${NF0.format(Math.abs(x))} ft`), m = (x) => ltr(`${NF0.format(Math.abs(x) / FT_PER_M)} m`), m1 = (x) => ltr(`${NF1.format(Math.abs(x) / FT_PER_M)} m`);
/** clockHTML(seconds) -> «6:40 دقيقة», «1:06 ساعة» */
export function clockHTML(s) {
  if (!isNum(s) || s < 0) return "—";
  const t = Math.round(s), h = Math.floor(t / 3600), two = (n) => String(n).padStart(2, "0");
  return h ? `${ltr(`${h}:${two(Math.floor(t / 60) % 60)}`)} <small>ساعة</small>` : `${ltr(`${Math.floor(t / 60)}:${two(t % 60)}`)} <small>دقيقة</small>`;
}

// ---- the evaluation: three rows, each { ev, st, name, word, html }
/** landingRows(landing) -> softness, distance from the centre line, touchdown zone; st: ok | note | bad | none (not measured) */
export function landingRows(L) {
  const no = { st: "none", word: "ما انقاس", html: "" };
  const r = [];
  const s = L && isNum(L.sink_fps) && L.sink;
  r.push({ ev: "sink", name: "نعومة اللمسة", ...(s ? { st: { soft: "ok", firm: "note" }[s] || "bad", word: { soft: "ناعمة", firm: "قوية، ضمن الحد" }[s] || "قاسية، فوق الحد",
    html: `معدل النزول ${fpm(L.sink_fps)} (${fps1(L.sink_fps)})${isNum(L.limit_fps) ? `، وحد اللعبة ${fpm(L.limit_fps)}` : ""}.` } : no) });
  r.push({ ev: "center", name: "البعد عن خط الوسط", ...(L && isNum(L.cl_ft) ? { st: L.center ? "ok" : "note", word: L.center ? "على الخط" : "بعيد عن الخط",
    html: `${ft(L.cl_ft)} (${m1(L.cl_ft)})${L.cl_side === "right" ? " يمين الخط" : L.cl_side === "left" ? " يسار الخط" : " عن الخط"}${isNum(L.center_ft) ? `، والمطلوب ضمن ${ft(L.center_ft)}` : ""}.` } : no) });
  const z = L && isNum(L.past_ft) && L.zone, hi = L && Array.isArray(L.zone_ft) ? L.zone_ft[1] : null;
  r.push({ ev: "zone", name: "نقطة اللمس", ...(z ? { st: z === "in" ? "ok" : "note", word: { in: "بالمكان المطلوب", short: "قصير، قبل نقطة التصويب" }[z] || "طويل، بعد المكان المطلوب",
    html: L.past_ft < 0 ? `${ft(L.past_ft)} (${m(L.past_ft)}) قبل نقطة التصويب${isNum(hi) ? `، والمطلوب بعدها وحتى ${ft(hi)}` : ""}.` : `${ft(L.past_ft)} (${m(L.past_ft)}) بعد نقطة التصويب${isNum(hi) ? `، والمطلوب حتى ${ft(hi)}` : ""}.` } : no) });
  return r;
}
const rowHTML = (r) => `<li class="fl-ev" data-ev="${r.ev}" data-st="${r.st}"><span class="fl-ev-i">${MARK[r.st]}</span><span class="fl-ev-n">${r.name}</span><span class="fl-ev-w">${r.word}</span>${r.html ? `<span class="fl-ev-m">${r.html}</span>` : ""}</li>`;

// ---- the runway from above: up the page is the way the aircraft landed, so its left and right are the pilot's
/** runwayOf(world, landing) -> { width_ft, aim_ft } of the runway it touched (data/world.json), or null */
export function runwayOf(world, L) {
  const ap = world && L && (world.airports || []).find((a) => a.ident === L.airport);
  const rw = ap && (ap.runways || []).find((r) => (r.ids || []).includes(L.rwy));
  const mk = world && world.standards && world.standards.markings && world.standards.markings.aiming_start_ft;
  return rw && isNum(rw.wid_ft) ? { width_ft: rw.wid_ft, aim_ft: mk && isNum(mk.v) ? mk.v : null } : null;
}
const W = 128, H = 216, HALF = 38, PAD = 10;   // the drawing's box and half the runway's width in it (its width is drawn larger than its length)
export function runwaySVG(L, runway = null) {
  if (!L || !L.rwy || !isNum(L.cl_ft) || !isNum(L.past_ft) || !Array.isArray(L.zone_ft)) return "";
  const [z0, z1] = L.zone_ft, span = z1 - z0, aim = runway && isNum(runway.aim_ft) ? runway.aim_ft : null;
  const lo = Math.min(aim === null ? z0 - span : -aim, L.past_ft - span / 4), hi = Math.max(z1 + span / 2, L.past_ft + span / 4);
  const y = (f) => Math.round((H - PAD - ((f - lo) / (hi - lo)) * (H - 2 * PAD)) * 10) / 10;
  const half = runway && isNum(runway.width_ft) ? runway.width_ft / 2 : Math.max(L.cl_ft * 1.25, (L.center_ft || 0) * 4) || 1;
  const cx = W / 2, x = Math.round((cx + (L.cl_side === "left" ? -1 : 1) * Math.min(1, L.cl_ft / half) * HALF) * 10) / 10, ty = y(L.past_ft);
  const bar = (at, w) => `<rect x="${at}" y="${y(0) - 13}" width="${w}" height="13" class="m"/>`;
  const thr = aim === null ? "" : [-31, -23, -15, 9, 17, 25].map((d) => `<rect x="${cx + d}" y="${y(-aim) - 15}" width="5" height="12" class="m"/>`).join("") + `<text x="${cx}" y="${y(-aim) - 21}" class="n">${esc(L.rwy)}</text>`;
  const st = L.center && L.zone === "in" ? "ok" : "note";
  return `<svg class="fl-rw" viewBox="0 0 ${W} ${H}" focusable="false" aria-hidden="true"><rect x="${cx - HALF}" y="0" width="${2 * HALF}" height="${H}" class="r"/><path d="M${cx - HALF + 1.5} 0V${H}M${cx + HALF - 1.5} 0V${H}" class="e"/>
<rect x="${cx - HALF}" y="${y(z1)}" width="${2 * HALF}" height="${Math.round((y(z0) - y(z1)) * 10) / 10}" class="z"/><path d="M${cx} ${aim === null ? H : y(-aim) - 38}V0" class="c"/>${bar(cx - 29, 13)}${bar(cx + 16, 13)}${thr}
<path d="M${cx} ${ty}H${x}" class="l"/><g class="t" data-st="${st}"><circle cx="${x}" cy="${ty}" r="8"/><circle cx="${x}" cy="${ty}" r="3.2" class="d"/></g></svg>`;
}
function drawingHTML(L, runway) {
  const s = runwaySVG(L, runway);
  if (!s) return "";
  const key = (k, t) => `<li><i class="fl-rw-k" data-k="${k}" aria-hidden="true"></i>${t}</li>`;
  return `<figure class="fl-rw-f">${s}<figcaption><ul class="fl-rw-l">${key("touch", "مكان اللمس")}${key("aim", "نقطة التصويب")}${key("zone", "المكان المطلوب")}</ul><p>المدرج من فوق، وعرضه مكبّر${!L.center && !L.cl_side ? ". الرسم يبيّن البعد عن الخط، لا الجهة" : ""}.</p></figcaption></figure>`;
}

// ---- the words of the cards
/** what a safe landing still had to better, in its own words; «» when nothing had */
function leadHTML(rows, L) {
  const by = Object.fromEntries(rows.map((r) => [r.ev, r.st])), left = [];
  if (by.sink === "note") left.push("اللمسة كانت قوية");
  if (by.center === "note") left.push("نزلت بعيداً عن خط الوسط");
  if (by.zone === "note") left.push(L.zone === "short" ? "لمست قبل نقطة التصويب" : "لمست بعد المكان المطلوب");
  if (left.length) return `<p class="fl-end-lead">الهبوط ضمن حدوده، وباقي شي تحسّنه: ${left.join("، ")}.</p>`;
  return rows.every((r) => r.st === "ok") ? `<p class="fl-end-lead">لمسة ناعمة على خط الوسط وبالمكان المطلوب. عاشت إيدك.</p>` : "";
}
const WHY_HTML = {
  off_runway: () => "أول لمسة كانت على أرض خارج المدرج. المطلوب: تنزل العجلات على المدرج نفسه.",
  hard: (L) => (isNum(L.limit_fps) ? `معدل النزول عند اللمس ${fpm(L.sink_fps)} (${fps1(L.sink_fps)})، وحد اللعبة ${fpm(L.limit_fps)} (${fps1(L.limit_fps)}).` : `معدل النزول عند اللمس ${fpm(L.sink_fps)} (${fps1(L.sink_fps)}).`),
  excursion: (L) => (isNum(L.exc_kt) ? `طلعت العجلات من المدرج وأنت تجري عليه بسرعة ${ltr(`${NF0.format(L.exc_kt)} kt`)}. المطلوب: تبقى على المدرج حتى تتوقف.` : "طلعت العجلات من المدرج وأنت تجري عليه. المطلوب: تبقى على المدرج حتى تتوقف."),
  tail_strike: (L) => (isNum(L.tail_deg) ? `ضرب ذيل الطائرة بالمدرج وزاوية الأنف ${ltr(`${NF1.format(L.tail_deg)}°`)}. المطلوب: لا يلمس الذيل المدرج.` : "ضرب ذيل الطائرة بالمدرج. المطلوب: لا يلمس الذيل المدرج."),
};
function timesHTML(times, L) {
  const t = times || {}, air = isNum(t.air_s) ? t.air_s : isNum(t.air_h) ? t.air_h * 3600 : L && isNum(L.air_s) ? L.air_s : null;
  const cell = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const rows = [air === null ? "" : cell("وقت الطيران", clockHTML(air)), isNum(t.hobbs_h) ? cell("وقت المحرك", clockHTML(t.hobbs_h * 3600)) : "", isNum(t.landings) ? cell("مرات الهبوط", ltr(NF0.format(t.landings))) : ""].join("");
  return rows ? `<dl class="fl-end-t">${rows}</dl>` : "";
}
/** the softest touch the logbook knows, ft/s: the missions' sink rates and the old app's best Cessna landing (logbook.js read()); null = none */
export function bestSinkOf(book) {
  const all = [];
  for (const e of (book && book.entries) || []) for (const c of (!e.crashed && e.criteria) || []) if (c.id === "touchdown_sink" && isNum(c.val) && c.val > 0) all.push(c.val);
  for (const r of (book && book.legacy) || []) if (r.id === "old_best_landing" && isNum(r.sink_fpm) && r.sink_fpm > 0) all.push(r.sink_fpm / FPM_PER_FPS);
  return all.length ? Math.min(...all) : null;
}
const bestHTML = (best, L) => (!isNum(best) || !L || !isNum(L.sink_fps) ? "" : `<p class="fl-end-note">${L.sink_fps < best ? `أنعم من أحسن لمسة محفوظة بدفترك (${fpm(best)}).` : `أنعم لمسة محفوظة بدفترك: ${fpm(best)}.`}</p>`);
const BTN = { on: "كمّل الطيران", runway: "أعد من المدرج", again: "حاول مرة ثانية", log: "دفتر الطيار", cockpit: "رجوع للقمرة" };
// data-again: the crash screen's old name for the same button
const btns = (keys) => keys.map((k, i) => `<button type="button" class="btn${i ? " ghost" : ""}" data-end="${k}"${k === "again" ? " data-again" : ""}>${BTN[k]}</button>`).join("");

export function endHTML({ kind = "free", landing = null, times = null, saved = null, cause = "", detail = null, canGoOn = false, best = null, name = "", runway = null } = {}) {
  const L = landing, where = [name ? `المهمة: ${bidi(name)}` : "", L && L.rwy ? `المدرج ${ltr(L.rwy)}` : ""].filter(Boolean).join(" · ");
  const foot = btns(["again", ...(canGoOn ? ["on"] : []), "log", "cockpit"]);
  if (kind === "crash") {
    return cardHTML({ kind: "crash", id: "flEndT", mark: MARK.bad, title: "تحطّمت الطائرة", sub: name ? `المهمة: ${bidi(name)}` : "", foot,
      body: `<p class="fl-end-why" id="flEndD" data-cause>${esc(cause || "توقّفت الرحلة: تحطّمت الطائرة.")}</p>${detail && detail.length ? `<p class="fl-end-why2" data-detail>${partsHTML(detail, esc)}</p>` : ""}${timesHTML(times, null)}${savedHTML(saved)}` });
  }
  const rows = landingRows(L), draw = drawingHTML(L, runway), bounced = L && L.touches > 1 ? `<p class="fl-end-note">قفزت الطائرة بعد أول لمسة: عدد اللمسات ${ltr(String(L.touches))}، والمحسوبة أقواها.</p>` : "";
  const eva = (rs) => `<div class="fl-end-ev"${draw ? "" : " data-bare"}><ul class="fl-evs">${rs.map(rowHTML).join("")}</ul>${draw}</div>`;
  if (kind === "free" && L && L.safe === true && !(L.why && L.why.length)) {
    return cardHTML({ kind: "free", id: "flEndT", mark: MARK.ok, title: "هبطت بأمان", sub: where, foot: btns(["on", "runway", "log", "cockpit"]),
      body: `<div id="flEndD">${leadHTML(rows, L)}</div>${timesHTML(times, L)}${eva(rows)}${bounced}${bestHTML(best, L)}${savedHTML(saved)}` });
  }
  // not safe, or nothing that says it was: what happened first gives the title, each reason its sentence
  const why = ((L && L.why) || []).filter((k) => WHY_HTML[k]);
  const reasons = why.length ? why.map((k) => `<li data-why="${k}">${WHY_HTML[k](L)}</li>`).join("") : `<li data-why="unknown">ما وصل قياس لهذا الهبوط، فلا نقدر نقيّمه.</li>`;
  const rest = L && L.rwy ? rows.filter((r) => r.ev !== "sink" || !why.includes("hard")) : [];
  return cardHTML({ kind: "unsafe", id: "flEndT", mark: MARK.bad, title: WHY_TITLE[why[0]] || "انتهت الرحلة", sub: where, foot,
    body: `<ul class="fl-end-whys" id="flEndD">${reasons}</ul>${why.length ? `<p class="fl-db-tip" data-next><strong>المرة الجاية:</strong> ${ADVICE_AR[why[0]]}</p>` : ""}${timesHTML(times, L)}${rest.length ? eva(rest) : ""}${bounced}${savedHTML(saved)}` });
}
