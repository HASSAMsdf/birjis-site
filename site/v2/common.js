// Shared browser code of the v2 pages: who is signed in, sections owned, progress ("my journey"), the lesson/part loaders,
// quizzes, Meyslon in context, account and admin pages. Plain ES module, no framework. Paid text arrives from /api/... only
// after the server checked the entitlement, and is rendered by render.mjs (everything escaped).
import { esc, lessonBody, inline, safeNext } from "./render.mjs";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NF = new Intl.NumberFormat("en-US"); const DF = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", { year: "numeric", month: "long", day: "numeric" });
export const fmtDate = (iso) => { try { return DF.format(new Date(iso)); } catch { return iso; } };
const SEC_NAMES = { 1: "سيسنا 172", 2: "بوينغ 737", 3: "إيرباص A380 وبوينغ 747" };
async function api(path, opt = {}) {
  const r = await fetch(path, { credentials: "same-origin", headers: { "content-type": "application/json" }, ...opt });
  let j = null; try { j = await r.json(); } catch {}
  return { st: r.status, j };
}
// who is signed in: ONE GET /api/auth/me per page. The promise is kept (not only the answer), so the account chip, the progress sync, the
// section cards and the cockpit (cockpit/main.js), which all ask at load, share the same request
let ME = null;
export function me() {
  return ME || (ME = api("/api/auth/me").then((r) => (r.st === 200 && r.j ? r.j : { user: null, offline: r.st === 404 }), () => ({ user: null, offline: true })));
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
    const ctx = { facts: r.j.facts, glossary: r.j.glossary, sources: window.BIRJIS_SOURCES || {}, diagrams: new Set(window.BIRJIS_DIAGRAMS || []), asset: window.BIRJIS_ASSET || "", partName: (p) => (window.BIRJIS_PARTS || {})[p] };
    out.innerHTML = lessonBody(r.j.lesson, ctx); bindQuiz(out, id); if (r.j.draft) $("#draftBadge")?.removeAttribute("hidden"); return;
  }
  out.innerHTML = r.st === 401 ? lockedCard("هذا الدرس للمشتركين", "سجّل دخولك أولاً، ثم فعّل قسم سيسنا 172.", "/account/?next=" + encodeURIComponent(location.pathname), "تسجيل الدخول")
    : r.st === 402 ? lockedCard("هذا الدرس ضمن اشتراك قسم " + SEC_NAMES[sec], "اشتراك سنوي واحد يفتح كل دروس القسم وبطاقات القطع التفصيلية والاختبارات.", "/account/?buy=" + sec, "اشترك أو فعّل كوداً")
    : r.st === 404 ? `<div class="locked"><div class="lk" aria-hidden="true">✎</div><h2>الدرس قيد المراجعة</h2><p class="muted">سيُنشر بعد أن يراجعه مهندس أو طيار مؤهل.</p></div>`
    : `<p class="err">تعذّر تحميل الدرس. تأكد من الاتصال ثم <a href="">أعد المحاولة</a>.</p>`;
}
const lockedCard = (t, d, href, btn) => `<div class="locked"><div class="lk" aria-hidden="true">🔒</div><h2>${esc(t)}</h2><p class="muted">${esc(d)}</p><a class="btn" href="${esc(href)}">${esc(btn)}</a></div>`;

// ---- part page (detailed card is paid)
async function partPage(el) {
  const id = el.dataset.part, out = $("#partDetail"); markPart(id);
  out.innerHTML = '<div class="skel"></div><div class="skel" style="width:70%"></div>';
  const r = await api(`/api/part/1/${encodeURIComponent(id)}`).catch(() => ({ st: 0 }));
  if (r.st !== 200) { out.innerHTML = r.st === 401 || r.st === 402 ? lockedCard("البطاقة التفصيلية للمشتركين", "الوصف الكامل ونقاط الفحص وملاحظات الطيار والمواد والقطع ذات الصلة.", r.st === 401 ? "/account/?next=" + encodeURIComponent(location.pathname) : "/account/?buy=1", r.st === 401 ? "تسجيل الدخول" : "اشترك في قسم سيسنا 172") : r.st === 404 ? '<p class="muted">البطاقة التفصيلية قيد الإعداد.</p>' : '<p class="err">تعذّر التحميل.</p>'; return; }
  const p = r.j.part, F = r.j.facts, li = (a) => (a || []).map((x) => `<li>${inline(x, F)}</li>`).join("");
  const names = window.BIRJIS_PARTS || {};
  out.innerHTML = `${p.status !== "published" && p.status !== "reviewed" ? '<p><span class="badge-draft">مسودة قيد المراجعة</span></p>' : ""}
<h2>الوصف</h2>${String(p.description_ar).split(/\n\s*\n/).map((x) => `<p>${inline(x, F)}</p>`).join("")}
<h2>مكانها</h2><p>${inline(p.location_ar, F)}</p>
${p.inspection_ar?.length ? `<h2>نقاط الفحص (للمهندس)</h2><ul>${li(p.inspection_ar)}</ul>` : ""}${p.pilot_notes_ar?.length ? `<h2>ملاحظات الطيار</h2><ul>${li(p.pilot_notes_ar)}</ul>` : ""}
${p.materials_ar?.length ? `<h2>المواد</h2><ul>${li(p.materials_ar)}</ul>` : ""}${p.fasteners_ar?.length ? `<h2>المثبتات</h2><ul>${li(p.fasteners_ar)}</ul>` : ""}
${p.related?.length ? `<h2>قطع ذات صلة</h2><p class="chips">${p.related.map((x) => `<a class="chip" href="/c172/parts/${esc(x)}/">${esc(names[x] || x)}</a>`).join("")}</p>` : ""}
${p.lessons?.length ? `<h2>اعرضها في الدروس</h2><p class="chips">${p.lessons.map((x) => `<a class="chip" href="/c172/lessons/${x[0] === "E" ? "engineer" : "pilot"}/${esc(x.toLowerCase())}/"><bdi>${esc(x)}</bdi></a>`).join("")}</p>` : ""}
${p.needs_review?.length ? `<section class="review"><h2>قيد التحقق</h2><ul>${p.needs_review.map((n) => `<li>${inline(n.claim_ar, F)}</li>`).join("")}</ul></section>` : ""}`;
}

// ---- Meyslon about this page (server tier for subscribers; the page's own context is sent with the question)
function askBox() {
  const box = $("#askBox"); if (!box) return; const f = $("form", box), out = $(".ans", box);
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); const q = $("textarea", f).value.trim().slice(0, 600); if (!q) return;
    out.textContent = "ميسلون يفكّر…"; const ctx = box.dataset.ctx || document.title;
    const r = await api("/api/ask", { method: "POST", body: JSON.stringify({ prompt: `سؤال طالب عن صفحة في موقع بيرجس.\nالصفحة: ${ctx}\nملخصها: ${$('meta[name="description"]')?.content || ""}\nالسؤال: ${q}\nأجب بالعربية باختصار ودقة، ونبّه أن المرجع المعتمد هو دليل الطائرة وسلطة الطيران.`, lang: "ar" }) }).catch(() => ({ st: 0 }));
    out.textContent = r.st === 200 ? r.j.text : r.st === 402 ? "ميسلون على الخادم للمشتركين. افتح ميسلون في التطبيق للأجوبة من محتوى الموقع." : r.j?.message || "ميسلون غير متاح الآن. جرّب «اسأل ميسلون» داخل التطبيق: يجاوب من محتوى الموقع حتى بدون إنترنت.";
  });
}

// ---- section cards on hubs / home: owned or locked
async function sectionStates() {
  const cards = $$("[data-sec]"); if (!cards.length) return; const m = await me(); const ent = m.user?.ent || {};
  for (const c of cards) { const s = c.dataset.sec, st = $(".state", c); if (!st) continue;
    if (live(ent, s)) { st.innerHTML = `<span class="chip ok">✓ مفعّل حتى ${esc(fmtDate(ent[s].expires_at))}</span>`; const b = $(".buy", c); if (b) { b.textContent = "ادخل القسم"; b.href = c.dataset.href; } }
    else if (m.user) st.innerHTML = '<span class="chip lock">🔒 غير مفعّل</span>'; }
}

// ---- account page
async function accountPage() {
  const root = $("#account"); const m = await me();
  if (m.offline) { root.innerHTML = '<p class="err">الحسابات تعمل على الموقع المنشور فقط (تحتاج خادم الموقع).</p>'; return; }
  if (!m.user) return signinForm(root);
  const r = await api("/api/account"); if (r.st !== 200) { root.innerHTML = '<p class="err">تعذّر تحميل الحساب.</p>'; return; }
  const A = r.j, q = new URLSearchParams(location.search), provs = A.providers || [];
  // a model name such as «G1000 NXi-style» or «737-800» must not break at its hyphen (U+2011 is the non-breaking hyphen)
  const nbHyphen = (t) => t.replace(/(?<=\w)-(?=\w)/g, "\u2011");
  const row = (s) => { const e = A.ent[s.id], ok = e?.live; return `<div class="card sec" data-sec="${s.id}"><h3>${esc(s.name_ar)}</h3><p class="muted">${nbHyphen(esc(s.summary_ar))}</p>
    <div class="price"><b>$${s.price_usd}</b><span>سنوياً${s.price_iqd ? ` · يُدفع <bdi>${NF.format(s.price_iqd)} IQD</bdi>` : ""}</span></div>
    <p>${ok ? `<span class="chip ok">✓ مفعّل حتى ${esc(fmtDate(e.expires_at))}</span>` : e ? `<span class="chip lock">انتهى في ${esc(fmtDate(e.expires_at))}</span>` : '<span class="chip lock">غير مفعّل</span>'}</p>
    ${s.ready === false ? '<p class="muted">قريباً: محتوى هذا القسم قيد المراجعة، والاشتراك يفتح أول ما يُنشر.</p>' : s.sales_enabled && provs.length ? `<div class="toolbar">${provs.map((p) => `<button class="btn${p === "mock" ? " ghost" : ""}" data-buy="${s.id}" data-prov="${esc(p)}">${ok ? "جدّد سنة" : "اشترك"} · ${esc({ zaincash: "زين كاش", qicard: "كي كارد", mock: "دفع تجريبي" }[p] || p)}</button>`).join("")}</div>` : `<p class="muted">${s.sales_enabled ? "الدفع الإلكتروني غير مفعّل بعد." : "البيع غير مفتوح لهذا القسم بعد."} يمكنك التفعيل بكود.</p>`}</div>`; };
  root.innerHTML = `<p class="muted">مسجّل باسم <bdi>${esc(A.email)}</bdi> · <a href="/" >التطبيق</a></p>
  ${m.user.owner ? '<p><span class="chip ok">صاحب الموقع: صلاحيات كاملة</span> · <a href="/admin/">صفحة الإدارة</a></p>' : ""}
  ${q.get("pay") ? `<p id="payMsg" class="${q.get("pay") === "paid" ? "chip ok" : "err"}" role="status">${{ paid: "تم الدفع، وتفعّل القسم. شكراً!", pending: "الدفع قيد التأكيد… نتابع تلقائياً.", failed: "لم يكتمل الدفع، ولم يُخصم شيء يفعّل القسم.", invalid: "رابط الرجوع غير صالح.", unknown: "دفعة غير معروفة." }[q.get("pay")] || ""}</p>` : ""}
  ${(A.notices || []).length ? A.notices.map((n) => `<p class="callout warn"><strong class="ct">تذكير التجديد</strong>اشتراك ${esc(SEC_NAMES[n.section_id])} ينتهي بعد ${n.days_left} يوم (${esc(fmtDate(n.expires_at))}).</p>`).join("") : ""}
  <h2>الأقسام</h2><div class="grid">${A.sections.map(row).join("")}</div>
  <h2>عندك كود تفعيل؟</h2><form id="redeem" class="toolbar"><input class="search" name="code" dir="ltr" autocomplete="off" spellcheck="false" placeholder="BRJ-XXXXX-XXXXX-XXXXX-XXXXX" aria-label="كود التفعيل" required><button class="btn">فعّل</button></form><p id="redeemOut" role="status"></p>
  <h2>رحلتي</h2><div id="journey"></div>
  <h2>سجل الدفعات</h2>${A.payments.length ? `<div class="tablewrap"><table><thead><tr><th>التاريخ</th><th>القسم</th><th>المبلغ</th><th>الطريقة</th><th>الحالة</th></tr></thead><tbody>${A.payments.map((p) => `<tr><td>${esc(fmtDate(p.created_at))}</td><td>${esc(SEC_NAMES[p.section_id])}</td><td><bdi>${NF.format(p.amount)} ${esc(p.currency)}</bdi></td><td>${esc(p.provider)}</td><td>${esc({ paid: "مدفوع", pending: "قيد التأكيد", failed: "فشل", refunded: "مُسترجع" }[p.status] || p.status)}</td></tr>`).join("")}</tbody></table></div>` : '<p class="muted">لا دفعات بعد.</p>'}
  <p class="muted"><a href="/refund/">سياسة الاسترجاع</a> · <a href="/terms/">الشروط</a></p>`;
  journey($("#journey"));
  for (const b of $$("[data-buy]", root)) b.addEventListener("click", async () => { b.disabled = true; const x = await api("/api/checkout", { method: "POST", body: JSON.stringify({ section: +b.dataset.buy, provider: b.dataset.prov, lang: "ar" }) });
    if (x.st === 200 && x.j.redirectUrl) location.href = x.j.redirectUrl; else { b.disabled = false; toast({ sales_disabled: "البيع غير مفتوح لهذا القسم.", section_not_ready: "محتوى هذا القسم لم يُنشر بعد.", provider: "طريقة الدفع غير متاحة.", gateway: "بوابة الدفع لم تستجب، جرّب بعد قليل.", slow_down: "محاولات كثيرة، انتظر قليلاً." }[x.j?.error] || "تعذّر بدء الدفع."); } });
  $("#redeem").addEventListener("submit", async (e) => { e.preventDefault(); const code = e.target.code.value; const x = await api("/api/redeem", { method: "POST", body: JSON.stringify({ code }) });
    $("#redeemOut").textContent = x.st === 200 ? redeemDone(x.j) : ({ invalid: "الكود غير صحيح. تأكد من الحروف والأرقام وجرّب مرة ثانية.", used: "هذا الكود مستخدم من قبل بحساب ثاني. كل كود يشتغل مرة وحدة.", expired: "الكود منتهي.", already_yours: "هذا الكود مفعّل على حسابك من قبل.", slow_down: "محاولات كثيرة، انتظر ربع ساعة.", not_configured: "الأكواد غير مفعّلة بعد على الموقع." }[x.j?.error] || "تعذّر التفعيل."); if (x.st === 200) setTimeout(() => location.reload(), 2500); });
  if (q.get("ref") && q.get("pay") === "pending") { let n = 0; const tick = async () => { const s = await api("/api/payments/status?ref=" + encodeURIComponent(q.get("ref"))); if (s.j?.status === "paid") location.replace("/account/?pay=paid"); else if (s.j?.status === "failed") location.replace("/account/?pay=failed"); else if (++n < 20) setTimeout(tick, 4000); }; tick(); }
  const buy = q.get("buy"); if (buy) $(`[data-sec="${CSS.escape(buy)}"]`, root)?.scrollIntoView({ block: "center" });
}
/* the success line of the code box, from the server's answer: a voucher (one section), a prepaid code (several sections, an end date for
   each from the server) or the owner code */
function redeemDone(j) {
  if (j.kind === "owner") return "تم! حسابك صار حساب صاحب الموقع: صلاحيات كاملة.";
  if (j.kind !== "sections") return `تم! تفعّل قسم ${SEC_NAMES[j.section_id]} حتى ${fmtDate(j.expires_at)}.`;
  const secs = (j.sections || []).map(Number), ex = j.expires_at || {}, days = [...new Set(secs.map((s) => fmtDate(ex[s])))];
  const all = Object.keys(SEC_NAMES).every((s) => secs.includes(+s)), names = secs.map((s) => SEC_NAMES[s]).join(" و");
  if (days.length === 1) return all ? `تم! تفعّلت الأقسام الثلاثة حتى ${days[0]}.` : secs.length === 1 ? `تم! تفعّل قسم ${names} حتى ${days[0]}.` : `تم! تفعّلت الأقسام: ${names} حتى ${days[0]}.`;
  return `تم! تفعّلت ${all ? "الأقسام الثلاثة" : "الأقسام"}: ${secs.map((s) => `${SEC_NAMES[s]} حتى ${fmtDate(ex[s])}`).join("، ")}.`;
}
function journey(el) {
  const p = progress(), done = Object.values(p.lessons).filter((x) => x.done).length;
  el.innerHTML = `<div class="chips"><span class="chip">دروس مكتملة: <bdi>${done}</bdi></span><span class="chip">قطع مكتشفة: <bdi>${p.parts.length}</bdi> / 100</span><span class="chip">أيام تعلّم: <bdi>${p.days.length}</bdi></span></div>
  <p class="chips">${Object.entries(BADGES).map(([k, v]) => `<span class="chip ${p.badges.includes(k) ? "ok" : "lock"}">${p.badges.includes(k) ? "★" : "☆"} ${esc(v)}</span>`).join("")}</p>`;
}
function signinForm(root) {
  const next = new URLSearchParams(location.search).get("next") || "";
  root.innerHTML = `<div class="card" style="max-width:440px"><h2 style="margin-top:0">تسجيل الدخول</h2><form id="si"><label class="field">البريد الإلكتروني<input name="email" type="email" dir="ltr" autocomplete="email" required></label>
  <label class="field">كلمة السر<input name="password" type="password" dir="ltr" autocomplete="current-password" minlength="8" required></label>
  <div class="toolbar"><button class="btn" name="go" value="login">دخول</button><button class="btn ghost" name="go" value="register">حساب جديد</button></div><p id="siOut" role="status" class="muted"></p></form>
  <p class="muted">الدخول يبقى محفوظاً على هذا الجهاز سنة كاملة. يمكنك أيضاً الدخول بـGoogle من <a href="/">التطبيق</a>.</p></div>`;
  $("#si").addEventListener("submit", async (e) => { e.preventDefault(); const go = e.submitter?.value || "login", f = e.target;
    const x = await api("/api/auth/" + go, { method: "POST", body: JSON.stringify({ email: f.email.value, password: f.password.value, name: "" }) });
    if (x.st === 200 || x.st === 201) location.href = safeNext(next, location.origin);   // a new account answers 201 Created
    else $("#siOut").textContent = { wrong_login: "البريد أو كلمة السر غير صحيحة.", email_taken: "هذا البريد مسجّل، اضغط «دخول».", weak_password: "كلمة السر قصيرة (8 أحرف على الأقل).", bad_email: "البريد غير صحيح.", rate_limited: "محاولات كثيرة، انتظر قليلاً." }[x.j?.error] || "تعذّر الدخول."; });
}

// ---- admin page (the server checks the admin role on every call)
async function adminPage() {
  const root = $("#admin"), m = await me();
  if (!m.user?.admin) { root.innerHTML = '<p class="err">هذه الصفحة للمشرف فقط.</p>'; return; }
  const secOpts = Object.entries(SEC_NAMES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("");
  root.innerHTML = `<div class="grid">
  <form class="card" data-act="grant"><h3>منح / تمديد</h3><label class="field">البريد<input name="email" type="email" dir="ltr" required></label><label class="field">القسم<select name="section">${secOpts}</select></label><label class="field">أيام<input name="days" type="number" value="365" min="1" max="3650"></label><button class="btn">امنح</button></form>
  <form class="card" data-act="expiry"><h3>تاريخ انتهاء محدد</h3><label class="field">البريد<input name="email" type="email" dir="ltr" required></label><label class="field">القسم<select name="section">${secOpts}</select></label><label class="field">التاريخ<input name="date" type="date" required></label><label class="field">السبب<input name="reason" dir="auto"></label><button class="btn">احفظ</button></form>
  <form class="card" data-act="revoke"><h3>سحب قسم</h3><label class="field">البريد<input name="email" type="email" dir="ltr" required></label><label class="field">القسم<select name="section">${secOpts}</select></label><label class="field">السبب<input name="reason" dir="auto" required></label><button class="btn">اسحب</button></form>
  <form class="card" data-act="vouchers"><h3>أكواد تفعيل (CSV)</h3><label class="field">القسم<select name="section">${secOpts}</select></label><label class="field">العدد<input name="count" type="number" value="10" min="1" max="500"></label><label class="field">أيام<input name="days" type="number" value="365"></label><button class="btn">ولّد ونزّل</button></form>
  </div><p id="admOut" role="status"></p>
  <h2>بحث عن مستخدم</h2><form id="find" class="toolbar"><input class="search" name="email" type="email" dir="ltr" placeholder="email@example.com" required><button class="btn ghost">اعرض</button></form><pre id="findOut" dir="ltr" class="muted" style="white-space:pre-wrap"></pre>
  <h2>الدفعات المعلّقة</h2><div id="pend"></div><h2>سجل الإدارة</h2><div id="aud"></div>`;
  for (const f of $$("form[data-act]", root)) f.addEventListener("submit", async (e) => { e.preventDefault(); const b = Object.fromEntries(new FormData(f)); b.section = +b.section; if (b.days) b.days = +b.days; if (b.count) b.count = +b.count;
    const r = await fetch("/api/admin2/" + f.dataset.act, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });
    if (f.dataset.act === "vouchers" && r.ok) { const blob = await r.blob(), a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "birjis-codes.csv" }); a.click(); $("#admOut").textContent = "نزل ملف الأكواد. احفظه: لا يمكن عرضه مرة ثانية."; return; }
    const j = await r.json().catch(() => ({})); $("#admOut").textContent = r.ok ? "تم." : "خطأ: " + (j.error || r.status); loadLists(); });
  $("#find").addEventListener("submit", async (e) => { e.preventDefault(); const r = await api("/api/admin2/user?email=" + encodeURIComponent(e.target.email.value)); $("#findOut").textContent = JSON.stringify(r.j, null, 2); });
  async function loadLists() {
    const p = await api("/api/admin2/payments?status=pending"); $("#pend").innerHTML = (p.j?.payments || []).length ? `<div class="tablewrap"><table><tbody>${p.j.payments.map((x) => `<tr><td><bdi>${esc(x.ref)}</bdi></td><td>${esc(SEC_NAMES[x.section_id])}</td><td><bdi>${NF.format(x.amount)}</bdi></td><td>${esc(x.provider)}</td><td><button class="btn ghost" data-rec="${esc(x.ref)}">إعادة المطابقة</button></td></tr>`).join("")}</tbody></table></div>` : '<p class="muted">لا شيء.</p>';
    for (const b of $$("[data-rec]")) b.onclick = async () => { await api("/api/admin2/reconcile", { method: "POST", body: JSON.stringify({ ref: b.dataset.rec }) }); loadLists(); };
    const a = await api("/api/admin2/audit"); $("#aud").innerHTML = `<div class="tablewrap"><table><tbody>${(a.j?.audit || []).slice(0, 50).map((x) => `<tr><td>${esc(fmtDate(x.at))}</td><td><bdi>${esc(x.admin)}</bdi></td><td>${esc(x.action)}</td><td><bdi>${esc(x.target)}</bdi></td></tr>`).join("")}</tbody></table></div>`;
  }
  loadLists();
}

// ---- catalog filters (lessons and parts lists)
function catalog() {
  const tabs = $$(".tabs [role=tab]"); for (const t of tabs) t.addEventListener("click", () => { tabs.forEach((x) => x.setAttribute("aria-selected", String(x === t))); $$("[data-track]").forEach((p) => (p.hidden = p.dataset.track !== t.dataset.for)); });
  const s = $("#q"); if (s) s.addEventListener("input", () => { const v = s.value.trim().toLowerCase(); $$(".items li").forEach((li) => (li.hidden = v && !li.textContent.toLowerCase().includes(v))); });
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
