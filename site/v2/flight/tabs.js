// The five tabs of the cockpit (docs/cockpit-restore-contract.md §1): their bar, the pages of «رحلة كاملة» and «طيران حر» (the missions'
// ladder and the briefing are mission_view.js, the logbook logbook_view.js), and the drawer's list of views. HTML only, no DOM: Node reads it
// (tests/sim/tabs.test.mjs). Every Arabic word has its English in i18n_words.js.
//
//   TABS                          [id, name], in the owner's order
//   tabOf(name, arg, fullId)      the tab a page belongs to: a briefing is the missions', the full flight's own briefing the full flight's
//   tabBarHTML()
//   fullHTML({ def, best, tries, lock, names })   the full flight: its stages by number, its best grade, its way in
//   freeHTML({ starts, opts, wx, lock })    «من أين تبدأ الرحلة؟»: the conditions, then the starts, each one tap from its flight
//   freeOpts(P), windOf(P, wx, hdg)      the conditions a student may choose, and the wind of a choice as sim/hook.js takes it
//   viewRowsHTML(views, { base, word })  one view a row; one that is split in left and right has its buttons side by side, left at the left

import { esc } from "./ui.js";
import { partsHTML } from "./freeflight.js";
import { ltr, TIME_AR } from "./mission_view.js";

export const TABS = [["cockpit", "القمرة"], ["missions", "المهمات"], ["full", "رحلة كاملة"], ["free", "طيران حر"], ["logbook", "دفتر الطيار"]];
export const isTab = (t) => TABS.some((x) => x[0] === t);
export const tabOf = (name, arg, fullId) => (name === "brief" ? (arg === fullId ? "full" : "missions") : isTab(name) ? name : null);
export const tabBarHTML = () => `<div class="fl-tabs" role="tablist" aria-label="القمرة">${TABS.map(([id, ar], i) => `<button type="button" role="tab" id="flTab-${id}" data-tab="${id}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">${ar}</button>`).join("")}</div>`;

const n0 = new Intl.NumberFormat("en-US");
// ---- «رحلة كاملة»
/** names: the words of the phases (main.js PHASE_AR); lock = ready HTML of what opens it (its own rule), or "" when it is open */
export function fullHTML({ def, best = null, tries = 0, lock = "", names }) {
  const phases = def.phases || [], id = esc(def.id);
  const grade = best ? `<p class="fl-mc-k">أفضل درجة ${ltr(best)}<span class="muted"> · المحاولات ${ltr(n0.format(tries))}</span></p>` : "";
  const way = lock || `<div class="fl-br-btns"><button type="button" class="btn" data-play="${id}">ابدأ الطيران</button><a class="btn ghost" href="#mission-${id}" data-nav>الإيجاز</a></div>`;
  return `<section class="fl-full" aria-labelledby="flFullT"><h2 id="flFullT">رحلة كاملة</h2><p class="muted">${esc(def.title_ar)}: من الجولة حول الطائرة وتشغيلها إلى الإقلاع ودورة المطار والهبوط، ثم الرجوع للموقف وإطفائها وتأمينها، بكل القوائم.</p>${grade}${way}
<h3 class="fl-dh" id="flStagesT">مراحل الرحلة</h3><ol class="fl-stages" aria-labelledby="flStagesT">${phases.map((p, i) => `<li><span class="fl-stage-n">${ltr(String(i + 1))}</span><span>${esc(names[p] || p)}</span></li>`).join("")}</ol>
<p class="muted fl-note">الرحلة تنكتب بدفتر الطيار بعد ما تأمّن الطائرة، مو قبل.</p></section>`;
}

// ---- «طيران حر»
/** The conditions of a free flight: [value, Arabic]. The winds' numbers are the game's (data/c172s-training-values.json game.free.wind:
 *  the angle from the runway in use and the knots, in this order) */
export function freeOpts(P) {
  const w = P.v("game.free.wind"), kt = (i) => `${n0.format(w[i][1])} kt`;
  return {
    time: Object.entries(TIME_AR).map(([v, [ar]]) => [v, ar]),
    wind: [["calm", "بلا ريح"], ["cross", `جانبية خفيفة: ${kt(0)}`], ["cross2", `جانبية قوية: ${kt(1)}`], ["head", `أمامية: ${kt(2)}`], ["tail", `خلفية: ${kt(3)}`]],
    turb: [["0", "هواء هادئ"], ["1", "مطبات خفيفة"], ["2", "مطبات متوسطة"], ["3", "مطبات شديدة"]],
    fail: [["", "بلا أعطال"], ["engine", "المحرك يتوقف بعد الإقلاع"]],
  };
}
const OPT_AR = { time: "الوقت", wind: "الريح", turb: "الهواء", fail: "الأعطال" };
const WINDS = ["cross", "cross2", "head", "tail"];
/** The wind of a choice for a runway heading (°): { dir, kt, gust_kt, turb }, from the right for a crosswind */
export function windOf(P, wx, hdg) {
  const i = WINDS.indexOf(wx && wx.wind), [rel, kt] = i < 0 ? [0, 0] : P.v("game.free.wind")[i];
  return { dir: kt ? ((hdg + rel) % 360 + 360) % 360 : 0, kt, gust_kt: 0, turb: Number(wx && wx.turb) || 0 };
}
/** old = the app around the page has the simple flight of before (its airports and weather): one line under the starts leads to it */
export function freeHTML({ starts, opts, wx = {}, lock = "", old = false }) {
  const sel = (k) => `<label class="fl-fopt"><span>${OPT_AR[k]}</span><select data-fopt="${k}">${opts[k].map(([v, ar]) => `<option value="${v}"${String(wx[k] ?? "") === v ? " selected" : ""}>${esc(ar)}</option>`).join("")}</select></label>`;
  const go = (st) => `<button type="button" class="fl-startbtn" data-fly="${esc(st.id)}"><span class="fl-st-t">${partsHTML(st.title, esc)}</span><span class="fl-st-n">${partsHTML(st.note, esc)}</span><span class="fl-st-go">ابدأ الطيران</span></button>`;
  return `<section class="fl-free" aria-labelledby="flFreeT"><h2 id="flFreeT">من أين تبدأ الرحلة؟</h2>${lock || `<div class="fl-fopts" role="group" aria-label="ظروف الرحلة">${Object.keys(OPT_AR).map(sel).join("")}</div>
<div class="fl-starts" role="group" aria-labelledby="flFreeT">${starts.map(go).join("")}</div>`}${old ? `<div class="fl-oldfly"><p class="muted">الطيران البسيط من النسخة السابقة: مطارات أكثر، وطقس تختاره.</p><button type="button" class="btn ghost" data-oldfly>افتح الطيران البسيط</button></div>` : ""}</section>`;
}

// ---- the drawer's views (camera.js views(): { name, part, parts, path })
/** base(v) = the view's name, word(v) = the words of its part («اليسار»). The left half stands in the left column, the right one in the right,
 *  whatever the page's direction: the row is dir="ltr", as the panel itself */
export function viewRowsHTML(views, { base, word }) {
  const rows = [];
  for (const v of views) { const r = rows[rows.length - 1]; if (r && r[0].name === v.name) r.push(v); else rows.push([v]); }
  const btn = (v, inner, more = "") => `<button type="button" class="fl-pre" data-preset="${esc(v.name)}" data-part="${v.part}" aria-pressed="false"${more}>${inner}</button>`;
  return rows.map((r) => {
    if (r.length < 2) return `<div class="fl-prow">${btn(r[0], esc(base(r[0])))}</div>`;
    const col = (v) => { const c = (v.path || [])[0]; return c && c[0] === "x" ? c[1] + 1 : 0; };
    const n = r.every(col) ? 2 : r.length;   // halves cut again on a small screen stand under each other in their own column: every button keeps its size
    return `<div class="fl-prow" dir="ltr" data-n="${n}">${r.map((v) => btn(v, `<span class="fl-pre-t" dir="rtl"><span class="fl-pre-n">${esc(base(v))}</span><span class="fl-sr">: </span><span class="fl-pre-h">${esc(word(v))}</span></span>`, col(v) ? ` data-col="${col(v)}"` : "")).join("")}</div>`;
  }).join("");
}
