// The pilot's logbook as HTML (Phase 6, M6; decision ق165; docs/flight-design.md «الشاشات» 6): per mission the best grade, the
// attempts, the hours and the stamp; the totals; the last flights; the old app's rows; a note for a key that could not be read.
// No DOM needed to build it (Node tests call logbookHTML); renderLogbook(el, ...) puts it in an element. Arabic UI words are
// here (public UI labels); every value from storage is escaped; numbers, grades, dates and identifiers are Latin in
// <bdi dir="ltr">. The page passes the mission titles (public, data/missions.json; mission_view.js missionName) as { id: Arabic title }.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const NF1 = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const NF0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const ltr = (s) => `<bdi dir="ltr">${esc(s)}</bdi>`;
const hrs = (h) => ltr(NF1.format(Number(h) || 0));
const num = (n) => ltr(NF0.format(Number(n) || 0));
const GRADE_CLS = { S: "s", A: "a", B: "b", C: "c" };
const grade = (g) => (g && GRADE_CLS[g] ? `<span class="fl-log-g fl-log-g-${GRADE_CLS[g]}">${ltr(g)}</span>` : `<span class="fl-log-g fl-log-g-none" aria-label="بلا درجة">—</span>`);
const title = (titles, id) => (titles && typeof titles[id] === "string" && titles[id] ? esc(titles[id]).replace(/\d+ kt\b/, ltr) : `مهمة ${ltr(id)}`);   // a crosswind mission's wind, «… 10 kt»
const stars = (n) => `<span class="fl-log-stars" aria-label="${n} من 3 نجوم">${[0, 1, 2].map((i) => `<span class="${i < n ? "on" : ""}" aria-hidden="true">★</span>`).join("")}</span>`;

// the words of the old app's rows (sim/logbook.js legacyRows)
function legacyLine(r) {
  if (r.id === "old_best_landing") return `أفضل هبوط سجّلته: ${stars(r.stars)} بمعدل نزول ${num(r.sink_fpm)} قدم/دقيقة <span class="fl-log-note">(أي طائرة)</span>`;
  if (r.id === "old_cessna_landing") return "هبطت بالسيسنا مرة على الأقل";
  if (r.id === "old_landings") return `عدد مرات الهبوط المسجّلة: ${num(r.n)} <span class="fl-log-note">(كل الطائرات)</span>`;
  return null;
}
const CORRUPT = { progress: "ملف التقدّم المحفوظ على هذا الجهاز", flight: "ملخص الدفتر المحفوظ على هذا الجهاز", log: "سجل الرحلات المفصّل على هذا الجهاز" };

// logbookHTML(book, { titles, order, idPrefix }) → HTML string
//   book: createLogbook().read() → { summary, entries, legacy, state }; order: mission ids in the ladder's order (the rest after,
//   by id); idPrefix: for the headings' ids (one logbook per page by default)
export function logbookHTML(book, { titles = {}, order = [], idPrefix = "fl-log" } = {}) {
  const s = (book && book.summary) || { missions: {}, total: { n: 0, hobbs_h: 0, air_h: 0, landings: 0 }, last: [] };
  const st = (book && book.state) || {}, legacy = (book && book.legacy) || [];
  const ids = Object.keys(s.missions || {});
  const known = order.filter((id) => ids.includes(id)), rest = ids.filter((id) => !order.includes(id)).sort();
  const h = [];
  h.push(`<section class="fl-log" aria-labelledby="${idPrefix}-h">`);
  h.push(`<h2 id="${idPrefix}-h">دفتر الطيار</h2>`);
  if (s.student && (s.student.name || s.student.call)) h.push(`<p class="fl-log-who">${s.student.name ? esc(s.student.name) : ""}${s.student.name && s.student.call ? " · " : ""}${s.student.call ? ltr(s.student.call) : ""}</p>`);
  const t = s.total || {};
  h.push(`<dl class="fl-log-tot">`
    + `<div><dt>الرحلات</dt><dd>${num(t.n)}</dd></div>`
    + `<div><dt>ساعات المحرك <span class="fl-log-note">(${ltr("Hobbs")})</span></dt><dd>${hrs(t.hobbs_h)}</dd></div>`
    + `<div><dt>ساعات الطيران</dt><dd>${hrs(t.air_h)}</dd></div>`
    + `<div><dt>مرات الهبوط</dt><dd>${num(t.landings)}</dd></div></dl>`);
  if (!t.n) h.push(`<p class="fl-log-empty">لم تطر بعد على هذا الجهاز. أول رحلة تُكتب هنا مع درجتها وساعاتها.</p>`);
  if (known.length + rest.length) {
    h.push(`<h3 id="${idPrefix}-m">المهمات</h3><div class="fl-log-wrap"><table class="fl-log-t" aria-labelledby="${idPrefix}-m"><thead><tr>`
      + `<th scope="col">المهمة</th><th scope="col">أفضل درجة</th><th scope="col">المحاولات</th><th scope="col">ساعات المحرك</th><th scope="col">ساعات الطيران</th><th scope="col">الهبوط</th><th scope="col">الختم</th></tr></thead><tbody>`);
    for (const id of [...known, ...rest]) { const m = s.missions[id];
      h.push(`<tr data-mission="${esc(id)}"><th scope="row">${title(titles, id)}</th><td>${grade(m.best)}${m.best && m.points != null ? ` <span class="fl-log-note">${ltr(m.points)}</span>` : ""}</td><td>${num(m.n)}</td><td>${hrs(m.hobbs_h)}</td><td>${hrs(m.air_h)}</td><td>${num(m.landings)}</td>`
        + `<td>${m.stamp ? `<span class="fl-log-stamp" title="${esc(m.stamp)}">مختوم ${ltr(m.stamp)}</span>` : `<span class="fl-log-note">—</span>`}</td></tr>`); }
    h.push(`</tbody></table></div>`);
  }
  if ((s.last || []).length) {
    h.push(`<h3 id="${idPrefix}-l">آخر الرحلات</h3><ol class="fl-log-last" aria-labelledby="${idPrefix}-l">`);
    for (const f of s.last) h.push(`<li>${ltr(f.date)} · ${title(titles, f.mission)} · ${grade(f.grade)} · ${hrs(f.hobbs_h)} ساعة محرك · ${num(f.landings)} هبوط${f.stamp ? ' · <span class="fl-log-stamp">ختم</span>' : ""}${f.crashed ? ' · <span class="fl-log-bad">تحطّم</span>' : ""}</li>`);
    h.push(`</ol>`);
  }
  const old = legacy.map(legacyLine).filter(Boolean);
  if (old.length) {
    h.push(`<h3 id="${idPrefix}-o">من التطبيق القديم</h3><ul class="fl-log-old" aria-labelledby="${idPrefix}-o">${old.map((x) => `<li>${x}</li>`).join("")}</ul>`);
    h.push(`<p class="fl-log-note">تُقرأ من هذا الجهاز كما هي ولا تُغيَّر.</p>`);
  }
  const bad = Object.keys(CORRUPT).filter((k) => st[k] === "corrupt");
  if (bad.length) h.push(`<p class="fl-log-warn" role="note">${bad.map((k) => CORRUPT[k]).join("، ")}: تعذّرت قراءته، فتُرك كما هو ولم يُكتب فوقه.</p>`);
  h.push(`</section>`);
  return h.join("");
}
export function renderLogbook(el, book, opts) { if (el) el.innerHTML = logbookHTML(book, opts); return el; }
