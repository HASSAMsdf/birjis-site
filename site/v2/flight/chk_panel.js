// The Arabic panel of the MFD checklists, under the card of an MFD control (step B6-A, docs/flight-contract.md «Step B6, checklists»).
// The display draws the Latin lines (G1000 style, mfd_av.js pageChecklist); this panel gives their Arabic siblings, HTML over the
// scene (never inside it), and says why there is no list when there is none. Pure: checklistPanel(c, sys, ctx) -> HTML string ("" =
// nothing to add). ctx: { paid, texts (content/c172/cockpit-modes.json mfd_checklists, from GET /api/cockpit/1, or null),
// loading, facts, values }. This file carries no paid text: it shows what texts holds.
import { bidi, factHTML } from "./ui.js";

const MFD_KEYS = /^(?:mfd_softkey_\d+|mfd_ent|mfd_clr|mfd_fms_outer|mfd_fms_inner|mfd_menu)$/;
// the panel belongs to the MFD itself, to the softkey labelled CHKLIST, and to the MFD keys and knobs while the checklist page is shown
export function panelFor(c, sys) {
  const M = sys && sys.out && sys.out.av && sys.out.av.mfd;
  if (!c || !M) return false;
  if (c.id === "mfd") return true;
  const n = /^mfd_softkey_(\d+)$/.exec(c.id);
  if (n && M.softkeys && M.softkeys[Number(n[1]) - 1] && M.softkeys[Number(n[1]) - 1].label === "CHKLIST") return true;
  return MFD_KEYS.test(c.id) && !!(M.page && M.page.id === "checklist");
}

const T = (map, id, k) => (map && id && map[id] && typeof map[id][k] === "string" ? map[id][k] : "");

export function checklistPanel(c, sys, ctx = {}) {
  if (!panelFor(c, sys)) return "";
  const { paid = false, texts = null, loading = false, facts = {}, values = null } = ctx;
  const K = sys.out.av.mfd.chklist || {};
  const head = '<h4 class="fl-chk-t">قوائم الفحص على الشاشة</h4>';
  if (!paid) {
    return `<div class="fl-chk callout">${head}<p>قوائم الفحص على الشاشة متعددة الوظائف للمشتركين في قسم سيسنا 172: قوائمنا العادية وقوائم الطوارئ بكلماتنا، سطر لاتيني على الشاشة وترجمته العربية هنا.</p>`
      + '<p class="fl-muted">بدون ملف قوائم، مثل جهاز حقيقي بلا بطاقة القوائم، لا يعمل مفتاح <bdi dir="ltr">CHKLIST</bdi>، وصفحة القوائم (بالمقبض الكبير) تقول <bdi dir="ltr">NO CHECKLIST FILE</bdi>.</p></div>';
  }
  if (!texts || !K.available) {
    return `<div class="fl-chk callout">${head}<p>${loading ? "جارٍ تحميل قوائم الفحص من الخادم…" : "لم تصل قوائم الفحص من الخادم بعد، فالشاشة تقول <bdi dir=\"ltr\">NO CHECKLIST FILE</bdi>. افتح القمرة من جديد بعد قليل."}</p></div>`;
  }
  const ids = K.ids || {}, G = (K.groups || [])[K.group] || {};
  const gName = T(texts.groups, ids.group, "chk_grp_ar"), lName = T(texts.lists, ids.list, "chk_list_ar");
  const items = K.items || [], done = items.filter((x) => x.checked).length;
  const fmt = (s) => factHTML(s, facts, values);
  const rows = items.map((x, i) => {
    const cur = K.field === "items" && !K.goNext && i === K.item;
    const line = T(texts.lines, x.id, "chk_line_ar"), act = T(texts.lines, x.id, "chk_act_ar");
    return `<li${x.checked ? " data-done" : ""}${cur ? ' aria-current="true"' : ""}><span class="fl-chk-m" aria-hidden="true">${x.checked ? "✓" : ""}</span>${fmt(line)}${act ? `: <span class="fl-chk-a">${fmt(act)}</span>` : ""}${x.checked ? '<span class="sr-only"> (منجز)</span>' : ""}</li>`;
  }).join("");
  const status = K.finished ? '<p class="fl-chk-s" data-ok>القائمة منتهية: كل بنودها مؤشَّرة.</p>' : `<p class="fl-chk-s">لم تنته القائمة: <bdi dir="ltr">${done}/${items.length}</bdi> مؤشَّرة.</p>`;
  const next = K.goNext ? '<p class="fl-muted">المؤشر على «الانتقال للقائمة التالية؟»: اضغط <bdi dir="ltr">ENT</bdi>.</p>' : "";
  return `<div class="fl-chk callout">${head}<p class="fl-chk-where">${bidi(gName)}${G.emergency ? ' <span class="chip warn">طوارئ</span>' : ""} · <strong>${bidi(lName)}</strong></p>`
    + `<ol class="fl-chk-l">${rows}</ol>${status}${next}<p class="fl-muted fl-chk-n">${bidi(texts.chk_poh_ar || "")}</p></div>`;
}

// The game's checklists in a mission (Phase 6, core 1, ق173): the lists the mission's runner has open (sim/checklist.js state(),
// emergency lists first), with the same look as the MFD panel above: a check mark on a done item, the item the runner waits for
// marked current, and a «تم» key on a manual item (or «أكّد» on a preset one) for the pilot's own tick. The line of each item is the
// subscriber's (texts = mfd_checklists, keyed by item id like the unit's), else label(itemId) (the name of its control, public).
// Pure: missionListsHTML(lists, { texts, label, name, facts, values }) -> HTML string.
export function missionListsHTML(lists, ctx = {}) {
  const { texts = null, label = () => "", name = (id) => id, facts = {}, values = null } = ctx;
  const fmt = (s) => factHTML(s, facts, values);
  return (lists || []).map((s) => {
    const at = s.cursor || s.current;
    const rows = (s.items || []).map((x) => {
      const cur = !x.done && x.id === at, open = !x.done && !x.skipped;
      const line = T(texts && texts.lines, x.id, "chk_line_ar"), act = T(texts && texts.lines, x.id, "chk_act_ar");
      const text = line ? `${fmt(line)}${act ? `: <span class="fl-chk-a">${fmt(act)}</span>` : ""}` : (label(x.id) || `<bdi dir="ltr">${x.id}</bdi>`);
      const note = x.ooo ? "بغير ترتيبه" : x.skipped ? "تخطّيته" : x.preset && !x.done ? "صحيح من البداية: أكّده" : !x.auto && open ? "يدوي" : "";
      const key = open && (!x.auto || x.preset) ? `<button type="button" class="btn ghost fl-chk-tick" data-tick="${x.id}"${x.preset ? ' data-en="Confirm">أكّد' : ' data-en="Done">تم'}</button>` : "";
      return `<li data-item="${x.id}"${x.done ? " data-done" : ""}${cur ? ' aria-current="true"' : ""}><span class="fl-chk-m" aria-hidden="true">${x.done ? "✓" : x.skipped ? "–" : ""}</span><span class="fl-chk-x">${text}${note ? ` <span class="fl-chk-o">${note}</span>` : ""}${x.done ? '<span class="sr-only"> (منجز)</span>' : ""}</span>${key}</li>`;
    }).join("");
    const done = (s.items || []).filter((x) => x.done).length, n = (s.items || []).length;
    return `<div class="fl-chk callout fl-chk-game" data-list="${s.id}"><h4 class="fl-chk-t">${name(s.id)}${/^em_/.test(s.id) ? ' <span class="chip warn">طوارئ</span>' : ""}</h4><ol class="fl-chk-l">${rows}</ol>`
      + `<p class="fl-chk-s"${done === n ? " data-ok" : ""}><bdi dir="ltr">${done}/${n}</bdi> منجزة</p></div>`;
  }).join("");
}

// the panel's look (added once by the page next to ui.js's own CSS); logical properties only, letter-spacing 0 for Arabic
export const CHK_CSS = `:where(.fl-chk){margin-block-start:8px;padding:10px 12px}
:where(.fl-chk-t){margin:0 0 6px;font-size:16px}
:where(.fl-chk) p{margin:0 0 6px}
:where(.fl-chk-l){margin:0 0 6px;padding-inline-start:0;list-style:none;display:grid;gap:2px}
:where(.fl-chk-l li){display:flex;gap:6px;align-items:baseline;padding:2px 6px;border-radius:8px}
:where(.fl-chk-l li[data-done]){color:var(--ok,#52C28A)}
:where(.fl-chk-l li[aria-current="true"]){outline:1px solid var(--ink,#FAFAFA)}
:where(.fl-chk-m){flex:none;inline-size:1em;text-align:center}
:where(.fl-chk-a){color:var(--muted,#A1A1AA)}
:where(.fl-chk-l li[data-done]) .fl-chk-a{color:inherit}
:where(.fl-chk-s){color:var(--warn,#F5C451)}
:where(.fl-chk-s[data-ok]){color:var(--ok,#52C28A)}
:where(.fl-chk-n){font-size:13px}
:where(.fl-chk-game .fl-chk-l li){align-items:center}
:where(.fl-chk-x){flex:1;min-inline-size:0}
:where(.fl-chk-o){color:var(--warn,#F5C451);font-size:13px}
:where(.fl-chk-tick){flex:none;min-block-size:44px;min-inline-size:56px;padding-inline:10px}
:where(.fl-chk) .sr-only{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
