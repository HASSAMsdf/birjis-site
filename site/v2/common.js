// Shared browser code of the v2 pages: who is signed in, sections owned, progress ("my journey"), the lesson/part loaders,
// quizzes, Meyslon in context, the account page (activation codes) and the door of the owner's panel (admin.js). Plain ES module, no framework. Paid text arrives from /api/... only
// after the server checked the entitlement, and is rendered by render.mjs (everything escaped).
import { esc, lessonBody, inline, safeNext, approxNote } from "./render.mjs";
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DF = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", { year: "numeric", month: "long", day: "numeric" });
export const fmtDate = (iso) => { try { return DF.format(new Date(iso)); } catch { return iso; } };
// sections 2 and 3 are the airliners': the site shows none (content/sections.json "visible": false), and what their codes still open is the library's lessons
export const SEC_NAMES = { 1: "سيسنا 172", 2: "دروس المكتبة", 3: "دروس المكتبة" };
export const secNames = (l) => [...new Set(l.map((s) => SEC_NAMES[s] || s))].join(" و");
// 1 / 2 / 3-10 / 11+ in Arabic: count(3, "دقيقة واحدة", "دقيقتين", "دقائق", "دقيقة")
export const count = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`);
export async function api(path, opt = {}) {
  const r = await fetch(path, { credentials: "same-origin", headers: { "content-type": "application/json" }, ...opt });
  let j = null; try { j = await r.json(); } catch {}
  return { st: r.status, j };
}
// who is signed in: ONE GET /api/auth/me per page. The promise is kept (not only the answer), so the account chip, the progress sync, the
// section cards and the cockpit (cockpit/main.js), which all ask at load, share the same request
let ME = null;
export function me() {
  return ME || (ME = api("/api/auth/me").then((r) => (r.st === 200 && r.j ? r.j : { user: null, offline: r.st === 404 }), () => ({ user: null, offline: true, net: true })));
}
const live = (ent, s) => !!ent?.[s]?.live;

// ---- header account chip
async function header() {
  const a = $("#acctChip"); if (!a) return; const m = await me();
  if (m.user) { a.textContent = ""; a.append(Object.assign(document.createElement("span"), { textContent: "◉" }), Object.assign(document.createElement("bdi"), { textContent: m.user.email.split("@")[0] })); a.href = "/account/"; a.setAttribute("aria-label", "حسابي: " + m.user.email); }
}

// ---- progress: localStorage first (works offline / signed out), merged with the server for signed-in users
const PK = "birjis-v2-progress";
export function progress() { try { return JSON.parse(localStorage.getItem(PK) || "null") || { lessons: {}, parts: [], badges: [], days: [] }; } catch { return { lessons: {}, parts: [], badges: [], days: [] }; } }
function saveProgress(p) { try { localStorage.setItem(PK, JSON.stringify(p)); } catch {} }
let syncT = 0;
export function markLesson(id, score) {
  const p = progress(), today = new Date().toISOString().slice(0, 10), o = p.lessons[id] || {};
  p.lessons[id] = { done: true, score: Math.max(o.score || 0, score), at: Date.now() }; if (!p.days.includes(today)) p.days.push(today);
  badges(p); saveProgress(p); clearTimeout(syncT); syncT = setTimeout(syncUp, 800); return p;
}
export function markPart(id) { const p = progress(); if (!p.parts.includes(id)) { p.parts.push(id); badges(p); saveProgress(p); clearTimeout(syncT); syncT = setTimeout(syncUp, 1500); } }
export const BADGES = { first_lesson: "أول درس", module_done: "وحدة كاملة", parts_100: "100 قطعة مكتشفة", cockpit_master: "إتقان القمرة", week_streak: "أسبوع متواصل" };
function badges(p) {
  const add = (b) => { if (!p.badges.includes(b)) { p.badges.push(b); toast("شارة جديدة: " + BADGES[b]); } };
  if (Object.keys(p.lessons).length) add("first_lesson");
  if (p.parts.length >= 100) add("parts_100");
  const d = [...p.days].sort(); let run = 1, best = 1; for (let i = 1; i < d.length; i++) { run = (Date.parse(d[i]) - Date.parse(d[i - 1]) === 864e5) ? run + 1 : 1; best = Math.max(best, run); } if (best >= 7) add("week_streak");
  const mods = window.BIRJIS_MODULES; if (mods) for (const ids of Object.values(mods)) if (ids.every((i) => p.lessons[i]?.done)) add("module_done");
}
async function syncUp() { const m = await me(); if (!m.user) return; const r = await api("/api/progress", { method: "PUT", body: JSON.stringify(progress()) }); if (r.st === 200) { const p = progress(); p.badges = [...new Set([...p.badges, ...r.j.badges])]; saveProgress(p); } }
async function syncDown() { const m = await me(); if (!m.user) return; const r = await api("/api/progress"); if (r.st !== 200) return; const p = progress(), s = r.j;
  for (const [k, v] of Object.entries(s.lessons || {})) if (!p.lessons[k] || (v.at || 0) > (p.lessons[k].at || 0)) p.lessons[k] = v;
  p.parts = [...new Set([...p.parts, ...(s.parts || [])])]; p.badges = [...new Set([...p.badges, ...(s.badges || [])])]; p.days = [...new Set([...p.days, ...(s.days || [])])]; saveProgress(p); syncUp(); }

export function toast(msg) { let t = $("#toast"); if (!t) { t = Object.assign(document.createElement("div"), { id: "toast" }); t.setAttribute("role", "status"); t.style.cssText = "position:fixed;inset-inline:16px;inset-block-end:calc(18px + var(--nl-badge-h,0px));margin-inline:auto;max-width:420px;background:#18181B;border:1px solid #3f3f46;color:#FAFAFA;padding:12px 16px;border-radius:14px;z-index:50;box-shadow:0 10px 30px rgba(0,0,0,.4);transition:opacity .3s"; document.body.append(t); }
  t.textContent = msg; t.style.opacity = "1"; clearTimeout(t._h); t._h = setTimeout(() => (t.style.opacity = "0"), 3200); }

// ---- quizzes (prerendered free lessons and fetched paid ones)
export function bindQuiz(root = document, lessonId = "") {
  for (const f of $$(".quizf", root)) f.addEventListener("submit", (e) => {
    e.preventDefault(); let right = 0; const qs = $$(".q", f);
    for (const q of qs) { const a = +q.dataset.a, pick = $("input:checked", q); $$("label", q).forEach((l, j) => l.classList.toggle("right", j === a));
      if (pick && +pick.value !== a) pick.closest("label").classList.add("wrong"); if (pick && +pick.value === a) right++; $(".why", q).hidden = false; }
    const pct = Math.round((right / qs.length) * 100); $(".score", f).textContent = `نتيجتك: ${right} من ${qs.length} (${pct}%)`;
    if (lessonId) markLesson(lessonId, pct);
  });
}

// ---- lesson page
async function lessonPage(el) {
  const id = el.dataset.lesson, sec = el.dataset.section || "1", out = $("#lessonBody");
  if (el.dataset.free === "1") { bindQuiz(document, id); return; }
  out.innerHTML = '<div class="skel"></div><div class="skel" style="width:80%"></div><div class="skel" style="width:60%"></div>';
  let r; try { r = await api(`/api/lesson/${sec}/${encodeURIComponent(id)}`); } catch { r = { st: 0 }; }
  if (r.st === 200) {
    const ctx = { facts: r.j.facts, glossary: r.j.glossary, sources: window.BIRJIS_SOURCES || {}, diagrams: new Set(window.BIRJIS_DIAGRAMS || []), asset: window.BIRJIS_ASSET || "", partName: (p) => (window.BIRJIS_PARTS || {})[p], hotspotName: (h) => (window.BIRJIS_HOTSPOTS || {})[h] };
    out.innerHTML = lessonBody(r.j.lesson, ctx); bindQuiz(out, id); if ($("figure[data-motion]", out)) import("./motion/page.js").then((m) => m.mountMotions(out, { facts: r.j.facts })).catch(() => {}); if (r.j.draft) $("#draftBadge")?.removeAttribute("hidden"); return;
  }
  out.innerHTML = r.st === 401 || r.st === 402 ? codeCard("هذا الدرس يحتاج كود تفعيل", `كود قسم ${SEC_NAMES[sec]} يفتح كل دروس القسم وبطاقات قطعه واختباراته.`, r.st === 402)
    : r.st === 404 ? `<div class="locked"><div class="lk" aria-hidden="true">✎</div><h2>الدرس قيد المراجعة</h2><p class="muted">سيُنشر بعد أن يراجعه مهندس أو طيار مؤهل.</p></div>`
    : `<p class="err">تعذّر تحميل الدرس. تأكد من الاتصال ثم <a href="">أعد المحاولة</a>.</p>`;
}
const lockedCard = (t, d, href, btn) => `<div class="locked"><div class="lk" aria-hidden="true">🔒</div><h2>${esc(t)}</h2><p class="muted">${esc(d)}</p><a class="btn" href="${esc(href)}">${esc(btn)}</a></div>`;

// a locked page: signed out, the sign-in first (then back here); signed in, the code box, and back here once the code is active
export const codeCard = (t, d, signedIn) => { const here = encodeURIComponent(location.pathname + location.hash);
  return signedIn ? lockedCard(t, d, `/account/?next=${here}#code`, "عندي كود") : lockedCard(t, d + " سجّل دخولك أولاً، وبعدها اكتب الكود.", `/account/?next=${here}`, "تسجيل الدخول"); };

// ---- part page (the detailed card opens with a code)
async function partPage(el) {
  const id = el.dataset.part, out = $("#partDetail"); markPart(id);
  out.innerHTML = '<div class="skel"></div><div class="skel" style="width:70%"></div>';
  const r = await api(`/api/part/1/${encodeURIComponent(id)}`).catch(() => ({ st: 0 }));
  if (r.st !== 200) { out.innerHTML = r.st === 401 || r.st === 402 ? codeCard("تفاصيل هذه القطعة تحتاج كود تفعيل", "كود قسم سيسنا 172 يفتح الوصف الكامل ونقاط الفحص وملاحظات الطيار والمواد والقطع ذات الصلة.", r.st === 402) : r.st === 404 ? '<p class="muted">البطاقة التفصيلية قيد الإعداد.</p>' : '<p class="err">تعذّر التحميل.</p>'; return; }
  const p = r.j.part, F = r.j.facts, li = (a) => (a || []).map((x) => `<li>${inline(x, F)}</li>`).join("");
  const names = window.BIRJIS_PARTS || {};
  out.innerHTML = `${p.status !== "published" && p.status !== "reviewed" ? '<p><span class="badge-draft">مسودة قيد المراجعة</span></p>' : ""}
<h2>الوصف</h2>${String(p.description_ar).split(/\n\s*\n/).map((x) => `<p>${inline(x, F)}</p>`).join("")}
<h2>مكانها</h2>${approxNote(p.place_approx)}<p>${inline(p.location_ar, F)}</p>
${p.inspection_ar?.length ? `<h2>نقاط الفحص (للمهندس)</h2><ul>${li(p.inspection_ar)}</ul>` : ""}${p.pilot_notes_ar?.length ? `<h2>ملاحظات الطيار</h2><ul>${li(p.pilot_notes_ar)}</ul>` : ""}
${p.materials_ar?.length ? `<h2>المواد</h2><ul>${li(p.materials_ar)}</ul>` : ""}${p.fasteners_ar?.length ? `<h2>المثبتات</h2><ul>${li(p.fasteners_ar)}</ul>` : ""}
${p.related?.length ? `<h2>قطع ذات صلة</h2><p class="chips">${p.related.map((x) => `<a class="chip" href="/c172/parts/${esc(x)}/">${esc(names[x] || x)}</a>`).join("")}</p>` : ""}
${p.lessons?.length ? `<h2>اعرضها في الدروس</h2><p class="chips">${p.lessons.map((x) => `<a class="chip" href="/c172/lessons/${x[0] === "E" ? "engineer" : "pilot"}/${esc(x.toLowerCase())}/"><bdi>${esc(x)}</bdi></a>`).join("")}</p>` : ""}
${p.needs_review?.length ? `<section class="review"><h2>قيد التحقق</h2><ul>${p.needs_review.map((n) => `<li>${inline(n.claim_ar, F)}</li>`).join("")}</ul></section>` : ""}`;
}

// ---- Meyslon about this page (server tier for accounts with an open section; the page's own context is sent with the question)
function askBox() {
  const box = $("#askBox"); if (!box) return; const f = $("form", box), out = $(".ans", box);
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); const q = $("textarea", f).value.trim().slice(0, 600); if (!q) return;
    out.textContent = "ميسلون يفكّر…"; const ctx = box.dataset.ctx || document.title;
    const r = await api("/api/ask", { method: "POST", body: JSON.stringify({ prompt: `سؤال طالب عن صفحة في موقع بيرجس.\nالصفحة: ${ctx}\nملخصها: ${$('meta[name="description"]')?.content || ""}\nالسؤال: ${q}\nأجب بالعربية باختصار ودقة، ونبّه أن المرجع المعتمد هو دليل الطائرة وسلطة الطيران.`, lang: "ar" }) }).catch(() => ({ st: 0 }));
    out.textContent = r.st === 200 ? r.j.text : r.st === 402 ? "ميسلون على الخادم يحتاج حساباً مفعّلاً بكود. افتح ميسلون في التطبيق للأجوبة من محتوى الموقع." : r.j?.message || "ميسلون غير متاح الآن. جرّب «اسأل ميسلون» داخل التطبيق: يجاوب من محتوى الموقع حتى بدون إنترنت.";
  });
}

// ---- section cards on hubs / home: open or waiting for a code
export const openTxt = (e) => (e.forever ? "مفتوح على حسابك" : `مفتوح حتى ${esc(fmtDate(e.expires_at))}`);
async function sectionStates() {
  const cards = $$("[data-sec]"); if (!cards.length) return; const m = await me(); const ent = m.user?.ent || {};
  for (const c of cards) { const s = c.dataset.sec, st = $(".state", c); if (!st) continue;
    if (live(ent, s)) { st.innerHTML = `<span class="chip ok">✓ ${openTxt(ent[s])}</span>`; $(".buy", c)?.remove(); }
    else if (m.user) st.innerHTML = '<span class="chip lock">يحتاج كود</span>'; }
}

// ---- account page: the code box, what is open, my journey. After a code the page is drawn again with the answer (no reload)
async function accountPage(done) {
  const root = $("#account"), m = await me();
  if (m.net) { root.innerHTML = '<p class="err">لا يوجد اتصال بالخادم. تأكد من الإنترنت.</p><button type="button" class="btn">أعد المحاولة</button>'; $("button", root).onclick = () => location.reload(); return; }
  if (m.offline) { root.innerHTML = '<p class="err">الحسابات تعمل على الموقع المنشور فقط (تحتاج خادم الموقع).</p>'; return; }
  if (!m.user) return signinForm(root);
  const r = await api("/api/account").catch(() => ({ st: 0 })); if (r.st !== 200) { root.innerHTML = '<p class="err">تعذّر تحميل الحساب. <a href="">أعد المحاولة</a></p>'; return; }
  const A = r.j, next = new URLSearchParams(location.search).get("next");
  // a model name such as «G1000 NXi-style» or «737-800» must not break at its hyphen (U+2011 is the non-breaking hyphen)
  const nbHyphen = (t) => t.replace(/(?<=\w)-(?=\w)/g, "\u2011");
  const row = (s) => { const e = s.id > 1 ? A.ent[best(s.id)] : A.ent[s.id], ok = e?.live;
    return `<div class="card sec still" data-sec="${s.id}"><h3>${esc(s.name_ar)}</h3><p class="muted">${nbHyphen(esc(s.summary_ar))}</p>
    <p>${ok ? `<span class="chip ok">✓ ${openTxt(e)}</span>` : e ? `<span class="chip lock">انتهى في ${esc(fmtDate(e.expires_at))}</span>` : '<span class="chip lock">يحتاج كود</span>'}</p>
    ${s.ready === false ? '<p class="muted">دروس هذا القسم قيد المراجعة، وتظهر هنا أول ما تُنشر.</p>' : ""}${ok ? `<a class="btn ghost" href="${esc(/\?/.test(s.path || "") ? s.path : (s.path || "") + "/")}">ادخل القسم</a>` : ""}</div>`; };
  const back = done && next && safeNext(next, location.origin);
  // a hidden section that a code opened earlier still shows, once, by what it opens: 2 and 3 are both the library, which opens with any
  // section, the Cessna's too (content.mjs libSecs), so it is open until the latest end, and only that end is worth a reminder
  const ent = A.ent || {}, endOf = (k) => (!ent[k] ? 0 : ent[k].forever ? 8.64e15 : Date.parse(ent[k].expires_at) || 0), last = (l) => l.sort((a, b) => !!ent[b].live - !!ent[a].live || endOf(b) - endOf(a))[0];
  const hid = last(Object.keys(ent).map(Number).filter((k) => !A.sections.some((s) => s.id === k)));
  const best = (id) => last(Object.keys(ent).filter((k) => SEC_NAMES[k] === SEC_NAMES[id] || (id > 1 && +k === 1)));
  const soon = [...new Map((A.notices || []).filter((n) => endOf(best(n.section_id)) <= Date.parse(n.expires_at)).map((n) => [SEC_NAMES[n.section_id], n])).values()];
  const cards = hid ? [...A.sections, { id: hid, name_ar: SEC_NAMES[hid], summary_ar: "الدروس العامة بهندسة الطائرات وصيانتها والطيران، داخل التطبيق.", path: "/?tab=learn" }] : A.sections;
  root.innerHTML = `<p class="muted">مسجّل باسم <bdi>${esc(A.email)}</bdi> · <a href="/">التطبيق</a>${m.user.admin ? ' · <a href="/admin/">لوحة الأكواد</a>' : ""}</p>
  ${done ? `<p class="callout tip" role="status" tabindex="-1" id="codeDone"><strong class="ct">${esc(done)}</strong>${back && back !== "/account/" ? `<a class="btn" href="${esc(back)}">ارجع إلى صفحتك</a>` : ""}</p>` : ""}
  ${soon.map((n) => `<p class="callout warn"><strong class="ct">قسم ${esc(SEC_NAMES[n.section_id])} ينقفل بعد ${count(n.days_left, "يوم واحد", "يومين", "أيام", "يوم")}</strong>آخر يوم ${esc(fmtDate(n.expires_at))}. اطلب كوداً جديداً من إدارة بيرجس.</p>`).join("")}
  <section class="card still codeBox" id="code"><h2>كود التفعيل</h2><p class="muted">اكتب الكود اللي استلمته من إدارة بيرجس. تكتبه مرة وحدة، ويبقى القسم مفتوحاً على هذا الحساب.</p>
  <form id="redeem"><input name="code" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="60" placeholder="BRJS-XXXX-XXXX-XXXX" aria-label="كود التفعيل" aria-describedby="redeemOut" required><button class="btn">فعّل الكود</button></form><p id="redeemOut" role="alert"></p></section>
  <h2>الأقسام</h2><div class="grid">${cards.map(row).join("")}</div>
  <h2>رحلتي</h2><div id="journey"></div>`;
  journey($("#journey")); $("#codeDone")?.focus();
  $("#redeem").addEventListener("submit", async (e) => { e.preventDefault(); const f = e.target, b = $("button", f), out = $("#redeemOut"); b.disabled = true; out.textContent = "";
    const x = await api("/api/redeem", { method: "POST", body: JSON.stringify({ code: f.code.value }) }).catch(() => ({ st: 0 })); b.disabled = false;
    if (x.st === 200) { if (x.j.kind === "owner") ME = null; return accountPage(codeDone(x.j)); }
    out.textContent = codeError(x.j); f.code.focus(); });
  if (location.hash === "#code" && !done) { $("#code").scrollIntoView({ block: "center" }); $("#redeem input").focus({ preventScroll: true }); }
}
// the answers of /api/redeem (the app says the same: src/js/186c AC_CODE)
const CODE_ERR = { invalid: "الكود غلط. تأكد من الحروف والأرقام وجرّب مرة ثانية.", used: "هذا الكود مفعّل على حساب ثاني. كل كود لطالب واحد.", revoked: "هذا الكود ملغي. راسل إدارة بيرجس.",
  expired: "انتهت مدة هذا الكود. اطلب كوداً جديداً من إدارة بيرجس.", already_yours: "هذا الكود مفعّل على حسابك من قبل.", already_open: "القسم مفتوح على حسابك على طول، فما استعملنا هذا الكود.",
  not_configured: "الأكواد غير مفعّلة بعد على الموقع.", signin: "انتهى دخولك. سجّل الدخول ثم اكتب الكود." };
function codeError(j) {
  if (j?.error === "slow_down") return `محاولات كثيرة. انتظر ${count(Math.max(1, j.retry_min | 0 || 15), "دقيقة واحدة", "دقيقتين", "دقائق", "دقيقة")} وجرّب مرة ثانية.`;
  const left = j?.error === "invalid" && j.left != null ? (j.left > 0 ? ` باقي لك ${count(j.left, "محاولة وحدة", "محاولتين", "محاولات", "محاولة")}.` : " هذي آخر محاولة، انتظر ربع ساعة.") : "";
  return (CODE_ERR[j?.error] || "تعذّر التفعيل. تأكد من الاتصال وجرّب مرة ثانية.") + left;
}
/* the success line, from the server's answer: an activation code or a prepaid code (an end date for each section, or one for all; the year 9999 = for ever)
   or the owner code */
function codeDone(j) {
  if (j.kind === "owner") return "تم! حسابك صار حساب صاحب الموقع: صلاحيات كاملة.";
  const secs = (j.sections || [j.section_id]).map(Number), ex = j.expires_at || {}, end = (s) => (typeof ex === "object" ? ex[s] : ex);
  const when = (s) => (j.forever || Date.parse(end(s)) >= Date.parse("9999-12-31") ? "" : ` حتى ${fmtDate(end(s))}`);
  const days = new Set(secs.map(when)), one = new Set(secs.map((s) => SEC_NAMES[s])).size === 1;
  if (days.size === 1) return one ? `تم! انفتح قسم ${secNames(secs)} على حسابك${when(secs[0])}.` : `تم! انفتحت الأقسام: ${secNames(secs)} على حسابك${when(secs[0])}.`;
  return `تم! انفتحت الأقسام: ${[...new Set(secs.map((s) => SEC_NAMES[s] + when(s)))].join("، ")}.`;
}
function journey(el) {
  const p = progress(), done = Object.values(p.lessons).filter((x) => x.done).length, all = Object.keys(window.BIRJIS_PARTS || {}).length;
  el.innerHTML = `<div class="chips"><span class="chip">دروس مكتملة: <bdi>${done}</bdi></span><span class="chip">قطع مكتشفة: <bdi>${p.parts.length}</bdi>${all ? ` / ${all}` : ""}</span><span class="chip">أيام تعلّم: <bdi>${p.days.length}</bdi></span></div>
  <p class="chips">${Object.entries(BADGES).map(([k, v]) => `<span class="chip ${p.badges.includes(k) ? "ok" : "lock"}">${p.badges.includes(k) ? "★" : "☆"} ${esc(v)}</span>`).join("")}</p>`;
}
function signinForm(root) {
  const next = new URLSearchParams(location.search).get("next") || "";
  root.innerHTML = `<div class="card" style="max-width:440px"><h2 style="margin-top:0">تسجيل الدخول</h2><form id="si"><label class="field">البريد الإلكتروني<input name="email" type="email" dir="ltr" autocomplete="email" required></label>
  <label class="field">كلمة السر<input name="password" type="password" dir="ltr" autocomplete="current-password" minlength="8" required></label>
  <div class="toolbar"><button class="btn" name="go" value="login">دخول</button><button class="btn ghost" name="go" value="register">حساب جديد</button></div><p id="siOut" role="status" class="muted"></p></form>
  <p class="muted">الدخول يبقى محفوظاً على هذا الجهاز سنة كاملة.${window.BIRJIS_GOOGLE ? ' يمكنك أيضاً الدخول بـGoogle من <a href="/">التطبيق</a>.' : ""}</p></div>`;
  $("#si").addEventListener("submit", async (e) => { e.preventDefault(); const go = e.submitter?.value || "login", f = e.target; $("#siOut").textContent = "";
    const x = await api("/api/auth/" + go, { method: "POST", body: JSON.stringify({ email: f.email.value, password: f.password.value, name: "" }) }).catch(() => ({ st: 0, j: { error: "net" } }));
    if (x.st === 200 || x.st === 201) location.href = safeNext(next, location.origin);   // a new account answers 201 Created
    else $("#siOut").textContent = { net: "لا يوجد اتصال بالخادم. تأكد من الإنترنت وحاول مرة ثانية.", wrong_login: "البريد أو كلمة السر غير صحيحة.", email_taken: "هذا البريد مسجّل، اضغط «دخول».", weak_password: "كلمة السر قصيرة (8 أحرف على الأقل).", bad_email: "البريد غير صحيح.", rate_limited: "محاولات كثيرة، انتظر قليلاً." }[x.j?.error] || "تعذّر الدخول."; });
}

// ---- the owner's panel: a file of its own (admin.js), asked for on /admin/ by an admin only. The server checks the admin on every call
async function adminPage() {
  const root = $("#admin"), m = await me();
  if (!m.user?.admin) { root.innerHTML = m.user ? '<p class="err">هذه الصفحة لصاحب الموقع فقط.</p>' : '<p class="err">هذه الصفحة لصاحب الموقع فقط. <a href="/account/?next=%2Fadmin%2F">سجّل دخولك</a></p>'; return; }
  (await import("./admin.js")).adminPanel(root);
}

// ---- catalog filters (lessons and parts lists)
// the search compares letters only: without vowel marks, with أإآ as ا, ة as ه and ى as ي
const plain = (t) => t.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, "").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
function catalog() {
  const tabs = $$(".tabs [role=tab]"); let find = () => {}; for (const t of tabs) t.addEventListener("click", () => { tabs.forEach((x) => x.setAttribute("aria-selected", String(x === t))); $$("[data-track]").forEach((p) => (p.hidden = p.dataset.track !== t.dataset.for)); find(); });
  const s = $("#q");
  if (s) { // while a word is typed only the units that hold a match show, open; an emptied box puts every unit back as it was
    const out = document.createElement("p"); out.className = "muted qout"; out.setAttribute("role", "status"); s.parentNode.after(out);
    const mods = $$(".mod").map((m) => ({ m, open: m.open, items: $$(".items li", m).map((li) => ({ li, t: plain(li.textContent) })) })); let was = false;
    const count = (n) => (n === 1 ? "نتيجة واحدة" : n === 2 ? "نتيجتان" : n < 11 ? `${n} نتائج` : `${n} نتيجة`);
    find = () => { const v = plain(s.value); let here = 0; const away = {};
      if (v && !was) mods.forEach((x) => (x.open = x.m.open));
      for (const { m, open, items } of mods) { let n = 0; for (const { li, t } of items) { const hit = !v || t.includes(v); li.hidden = !hit; if (hit) n++; }
        m.hidden = !n; if (v) m.open = n > 0; else if (was) m.open = open;
        const tr = m.closest("[data-track]"); if (tr?.hidden) away[tr.dataset.track] = (away[tr.dataset.track] || 0) + n; else here += n; }
      was = !!v; out.textContent = !v ? "" : here ? count(here) : "لا توجد نتيجة هنا. جرّب كلمة أقصر أو الاسم بالإنجليزي.";
      if (v) for (const [k, n] of Object.entries(away)) if (n) { const t = tabs.find((x) => x.dataset.for === k), b = document.createElement("button"); b.type = "button"; b.className = "btn ghost"; b.textContent = `${count(n)} في ${t.textContent.replace(/\s*\(.*/, "")}`; b.onclick = () => t.click(); out.append(" ", b); } };
    s.addEventListener("input", find); }
  const p = progress(); $$("[data-done]").forEach((li) => { if (p.lessons[li.dataset.done]?.done) li.querySelector(".t")?.insertAdjacentHTML("beforeend", ' <span class="chip ok">✓</span>'); });
}

// ---- the Netlify free-plan badge: on the free plan Netlify appends iframe#nl-badge-frame (fixed, bottom-right, z-index 2147483645, about
// 201x64 once sized; taller while its card is open) to every page and it cannot be hidden. html.nlBadge + --nl-badge-h (its closed height)
// let base.css keep our controls (the full-screen viewer's bar, the page end, the toast) above it. The app does the same (191a-x_nl_badge.js).
function nlBadge() {
  const root = document.documentElement; let cur = 0, fr = null, mo = null;
  const apply = (h) => { if (h === cur) return; cur = h; if (h > 0) { root.style.setProperty("--nl-badge-h", h + "px"); root.classList.add("nlBadge"); } else { root.style.removeProperty("--nl-badge-h"); root.classList.remove("nlBadge"); } };
  const measure = () => {
    const f = document.getElementById("nl-badge-frame") || document.getElementById("nl-hud-frame");
    if (f !== fr) { if (mo) mo.disconnect(); mo = null; fr = f; if (f) { mo = new MutationObserver(measure); mo.observe(f, { attributes: true, attributeFilter: ["style", "data-nl-ready"] }); } }
    if (!f) return apply(0);
    let h = Math.ceil(f.getBoundingClientRect().height || 0); if (!f.getAttribute("data-nl-ready") || h < 1 || h > 120) h = cur > 0 ? cur : 64;
    apply(h);
  };
  try { new MutationObserver(measure).observe(document.body, { childList: true }); measure(); } catch {}
}

document.addEventListener("DOMContentLoaded", async () => {
  nlBadge(); header(); syncDown(); sectionStates(); askBox(); catalog();
  // the article of a lesson or part page only: the live cockpit's view buttons have a data-part of their own, and at #cockpit they are
  // on the page before this runs
  const L = $("article[data-lesson]"); if (L) lessonPage(L);
  const P = $("article[data-part]"); if (P) partPage(P);
  if ($("#account")) accountPage(); if ($("#admin")) adminPage(); if ($("#journeyOnly")) journey($("#journeyOnly"));
});
