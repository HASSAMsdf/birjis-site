// The owner's panel on /admin/ (common.js loads it for an admin only): make activation codes, see the state of each, revoke one, and read the
// tries. Nothing here decides anything: every call is checked on the server (netlify/functions/admin2.mjs), and the server keeps only the hash
// of a code, so a code's text is on this screen once, right after it is made, and nowhere else.
import { esc } from "./render.mjs";
import { $, $$, api, SEC_NAMES as SHOWN_NAMES, count, fmtDate } from "./common.js";
// two hidden sections open the same thing (the library's lessons): the owner's panel tells them apart by their number
const SEC_NAMES = Object.fromEntries(Object.entries(SHOWN_NAMES).map(([k, v]) => [k, Object.values(SHOWN_NAMES).filter((x) => x === v).length > 1 ? `${v} (قسم ${k})` : v]));

const DT = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
const when = (iso) => { try { return DT.format(new Date(iso)); } catch { return iso; } };
const STATUS = { unused: "غير مستخدم", active: "مفعّل", revoked: "ملغي", expired: "منتهي" };
const CHIP = { unused: "", active: "ok", revoked: "bad", expired: "lock" };
const TRY = { ok: "تفعّل", invalid: "كود غلط", used: "كود طالب ثاني", revoked: "كود ملغي", expired: "كود منتهي", already_yours: "كوده نفسه مرة ثانية", already_open: "قسمه مفتوح أصلاً", slow_down: "تجاوز حد المحاولات", conflict: "ضغط متكرر", not_configured: "الأكواد غير مفعّلة على الخادم" };
const ERR = { not_configured: "الخادم ناقصه إعداد واحد قبل أن تشتغل الأكواد: VOUCHER_PEPPER.", count: "العدد من 1 إلى 500.", days: "عدد الأيام من 1 إلى 3650.", date: "آخر يوم للتفعيل لازم يكون بعد اليوم.", section: "اختر القسم.",
  no_user: "ما لقينا حساباً بهذا البريد.", no_code: "ما لقينا هذا الكود.", admin_only: "هذه الصفحة لصاحب الموقع فقط.", signin: "انتهى دخولك. سجّل الدخول من جديد." };
const say = (r) => ERR[r?.j?.error] || "ما وصل جواب من الخادم. جرّب مرة ثانية.";
const secs = (l) => (l.length >= Object.keys(SEC_NAMES).length ? "كل الأقسام" : l.map((s) => SEC_NAMES[s] || s).join(" و"));
const daysTxt = (d) => (d == null ? "على طول" : count(d, "يوم واحد", "يومين", "أيام", "يوم"));
const post = (path, b) => api("/api/admin2/" + path, { method: "POST", body: JSON.stringify(b) }).catch(() => ({ st: 0 }));
const get = (path) => api("/api/admin2/" + path).catch(() => ({ st: 0 }));
const secOpts = Object.entries(SEC_NAMES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("");

export function adminPanel(root) {
  let CODES = [], filter = "all", asking = "", editing = "", found = null;
  root.innerHTML = `
  <section class="card still"><h2>كود جديد</h2><form id="mk" class="adForm">
    <label class="field">اسم الطالب<input name="note" dir="auto" maxlength="80" autocomplete="off" placeholder="حتى تعرف الكود لمن"></label>
    <label class="field">القسم<select name="sec">${secOpts}<option value="all">كل الأقسام</option></select></label>
    <label class="field">المدة<select name="dur"><option value="">على طول</option><option value="365">سنة</option><option value="180">6 أشهر</option><option value="90">3 أشهر</option><option value="30">شهر</option><option value="x">عدد أيام…</option></select></label>
    <label class="field" hidden>عدد الأيام<input name="days" type="number" inputmode="numeric" min="1" max="3650" value="30"></label>
    <label class="field">عدد الأكواد<input name="count" type="number" inputmode="numeric" min="1" max="500" value="1" required></label>
    <label class="field">آخر يوم للتفعيل (اختياري)<input name="use_by" type="date"></label>
    <button class="btn">ولّد الكود</button></form><p id="mkErr" class="bad" role="alert"></p><div id="mkOut" aria-live="polite"></div></section>
  <h2>الأكواد</h2>
  <div class="tabs" id="flt" role="group" aria-label="حالة الكود"></div>
  <p><input id="cq" class="search" type="search" dir="auto" placeholder="ابحث باسم الطالب أو بريده، أو الصق الكود" aria-label="ابحث في الأكواد"></p>
  <p id="cMsg" role="status"></p><ul class="codes" id="codes"><li class="skel"></li></ul>
  <h2>محاولات التفعيل</h2><div id="tries"><div class="skel"></div></div>
  <details class="check" id="more"><summary>أدوات إضافية (بالبريد)</summary><div class="grid">
    <form class="card still" data-act="user"><h3>حساب طالب</h3><label class="field">البريد<input name="email" type="email" dir="ltr" required></label><button class="btn ghost">اعرض</button></form>
    <form class="card still" data-act="grant"><h3>افتح قسماً بلا كود</h3><label class="field">البريد<input name="email" type="email" dir="ltr" required></label><label class="field">القسم<select name="section">${secOpts}</select></label><label class="field">أيام (فارغ = على طول)<input name="days" type="number" min="1" max="3650"></label><button class="btn ghost">افتح</button></form>
    <form class="card still" data-act="expiry"><h3>تاريخ انتهاء محدد</h3><label class="field">البريد<input name="email" type="email" dir="ltr" required></label><label class="field">القسم<select name="section">${secOpts}</select></label><label class="field">التاريخ<input name="date" type="date" required></label><button class="btn ghost">احفظ</button></form>
    <form class="card still" data-act="revoke"><h3>اقفل قسماً</h3><label class="field">البريد<input name="email" type="email" dir="ltr" required></label><label class="field">القسم<select name="section">${secOpts}</select></label><label class="field">السبب<input name="reason" dir="auto" required></label><button class="btn ghost">اقفل</button></form>
    </div><p id="admOut" role="status"></p><h3>سجل الإدارة</h3><div id="aud"></div></details>`;

  // ---- make codes; their text is shown here once
  const mk = $("#mk"), dBox = mk.days.closest("label");
  mk.dur.addEventListener("change", () => { dBox.hidden = mk.dur.value !== "x"; });
  mk.addEventListener("submit", async (e) => { e.preventDefault(); const b = $("button", mk), out = $("#mkOut"); $("#mkErr").textContent = ""; b.disabled = true;
    const note = mk.note.value.trim(), d = mk.dur.value === "x" ? +mk.days.value : mk.dur.value ? +mk.dur.value : null;
    const r = await post("codes", { sections: mk.sec.value === "all" ? Object.keys(SEC_NAMES).map(Number) : [+mk.sec.value], count: +mk.count.value, days: d, note, use_by: mk.use_by.value || null });
    b.disabled = false; if (r.st !== 200) { $("#mkErr").textContent = say(r); return; }
    const L = r.j.codes, one = L.length === 1;
    out.innerHTML = `<div class="callout tip newCodes"><strong class="ct">${one ? "الكود جاهز" : `الأكواد جاهزة (${L.length})`}${note ? `: <bdi>${esc(note)}</bdi>` : ""}</strong>
      ${r.j.short ? `<p class="bad">انقطع الاتصال بالمخزن: انعمل ${count(L.length, "كود واحد", "كودين", "أكواد", "كوداً")} من ${L.length + r.j.short}. ولّد الباقي بعد شوي.</p>` : ""}<p>انسخ ${one ? "الكود" : "الأكواد"} هسه: ما ${one ? "ينعرض" : "تنعرض"} مرة ثانية، لأن الموقع يحفظ أثر الكود وليس نصه.</p>
      <ol>${L.map((c) => `<li><bdi dir="ltr" class="code">${esc(c.code)}</bdi><button type="button" class="btn ghost" data-copy="${esc(c.code)}">انسخ</button></li>`).join("")}</ol>
      ${one ? "" : `<div class="toolbar"><button type="button" class="btn" data-copy="${esc(L.map((c) => c.code).join("\n"))}">انسخ الكل</button><button type="button" class="btn ghost" data-csv>نزّل ملف</button></div>`}</div>`;
    out.onclick = async (ev) => { const t = ev.target.closest("button"); if (!t) return;
      if (t.dataset.copy) { let ok = true; try { await navigator.clipboard.writeText(t.dataset.copy); } catch { ok = false; } const was = t.textContent; t.textContent = ok ? "انتسخ" : "حدده وانسخه بيدك"; setTimeout(() => { t.textContent = was; }, 1800); }
      if ("csv" in t.dataset) { const csv = "\ufeffcode,id,sections,duration,note\n" + L.map((c) => [c.code, c.id, secs(r.j.sections || []), daysTxt(d), note].map(cell).join(",")).join("\n") + "\n";
        const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), download: `birjis-codes-${r.j.batch}.csv` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } };
    mk.note.value = ""; mk.count.value = 1; out.scrollIntoView({ block: "nearest" }); loadCodes(); });

  // ---- the list
  const shown = () => { const q = $("#cq").value.trim().toLowerCase();
    if (found) return found; return CODES.filter((c) => (filter === "all" || c.status === filter) && (!q || [c.note, c.student, c.id].some((x) => String(x).toLowerCase().includes(q)))); };
  function draw() {
    const n = (k) => CODES.filter((c) => c.status === k).length, L = shown(), MAX = 200;
    $("#flt").innerHTML = [["all", "الكل", CODES.length], ...Object.entries(STATUS).map(([k, v]) => [k, v, n(k)])].map(([k, v, x]) => `<button type="button" aria-pressed="${k === filter}" data-f="${k}">${v} <bdi>${x}</bdi></button>`).join("");
    $("#codes").innerHTML = L.slice(0, MAX).map((c) => `<li data-id="${esc(c.id)}"><div class="cH">${editing === c.id ? `<form class="cEdit"><input name="note" dir="auto" maxlength="80" value="${esc(c.note)}" aria-label="اسم الطالب"><button class="btn">احفظ</button><button type="button" class="btn ghost" data-no>لا</button></form>`
        : `<b>${c.note ? `<bdi>${esc(c.note)}</bdi>` : '<span class="muted">بلا اسم</span>'}</b><span class="chip ${CHIP[c.status]}">${STATUS[c.status]}</span>`}</div>
      <p class="cM">${esc(secs(c.sections))} · ${esc(daysTxt(c.days))} · انعمل ${esc(fmtDate(c.created_at))}${c.use_by && c.status === "unused" ? ` · يتفعّل لحد ${esc(fmtDate(c.use_by))}` : ""} · <bdi class="tag" title="رقم الكود بالسجل">${esc(c.id.slice(0, 8))}</bdi></p>
      ${c.student ? `<p class="cM">فعّله <bdi>${esc(c.student)}</bdi> في ${esc(fmtDate(c.redeemed_at))}${c.until ? ` · مفتوح لحد ${esc(fmtDate(c.until))}` : ""}</p>` : ""}${c.revoked_at ? `<p class="cM">التغى في ${esc(fmtDate(c.revoked_at))}</p>` : ""}
      ${asking === c.id ? `<div class="cAsk" role="group" aria-label="تأكيد الإلغاء"><span>${c.student ? "نلغي الكود ونقفل القسم على حساب الطالب؟" : "نلغي الكود؟ بعدها ما يتفعّل."}</span><button type="button" class="btn" data-yes>إي، ألغِه</button><button type="button" class="btn ghost" data-no>لا</button></div>`
        : editing === c.id ? "" : `<div class="cA"><button type="button" class="lnk" data-edit>عدّل الاسم</button>${c.status === "unused" || c.status === "active" ? '<button type="button" class="lnk bad" data-rev>ألغِ الكود</button>' : ""}</div>`}</li>`).join("")
      || `<li class="muted">${CODES.length ? "ما اكو كود بهذا البحث." : "ما اكو أكواد بعد. ولّد أول كود من فوق."}</li>`;
    if (L.length > MAX) $("#codes").insertAdjacentHTML("beforeend", `<li class="muted">معروض أول ${MAX} من ${L.length}. ضيّق البحث حتى تشوف الباقي.</li>`);
  }
  async function loadCodes() { const r = await get("codes"); if (r.st !== 200) { $("#codes").innerHTML = `<li class="bad">${esc(say(r))}</li>`; return; } CODES = r.j.codes; found = null; draw(); if (r.j.total > CODES.length) $("#cMsg").textContent = `معروض ${CODES.length} من ${r.j.total} كود.`; }
  $("#flt").addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (!b) return; filter = b.dataset.f; found = null; draw(); $(`[data-f="${filter}"]`, $("#flt")).focus(); });
  $("#cq").addEventListener("input", async (e) => { found = null; const q = e.target.value; draw(); $("#cMsg").textContent = "";
    if (q.replace(/[^A-Za-z0-9]/g, "").length < 16 || q.includes("@")) return;   // a whole code was pasted: only the server can tell which one it is
    const r = await post("codes/find", { code: q }); if ($("#cq").value !== q) return; found = r.st === 200 ? [r.j.code] : null; $("#cMsg").textContent = r.st === 200 ? "" : say(r); if (found) draw(); });
  $("#codes").addEventListener("click", async (e) => { const b = e.target.closest("button"), id = e.target.closest("li")?.dataset.id; if (!b || !id) return; const d = b.dataset;
    if ("edit" in d) { editing = id; asking = ""; draw(); $(".cEdit input")?.focus(); }
    else if ("rev" in d) { asking = id; editing = ""; draw(); $("[data-no]", $("#codes"))?.focus(); }
    else if ("no" in d) { asking = editing = ""; draw(); $(`[data-id="${id}"] .lnk`)?.focus(); }
    else if ("yes" in d) { b.disabled = true; const r = await post("codes/revoke", { id, reason: "" }); asking = ""; if (r.st === 200) put(r.j.code); draw();
      $("#cMsg").textContent = r.st !== 200 ? say(r) : r.j.open.length ? `التغى الكود، بس قسم ${secs(r.j.open)} باقي مفتوح للطالب لأن عنده كوداً ثانياً أو فتحته له بنفسك.` : "التغى الكود."; loadTries(); } });
  $("#codes").addEventListener("submit", async (e) => { e.preventDefault(); const id = e.target.closest("li").dataset.id, r = await post("codes/note", { id, note: e.target.note.value }); if (r.st === 200) { put(r.j.code); editing = ""; $("#cMsg").textContent = ""; } else $("#cMsg").textContent = say(r); draw(); });
  const put = (c) => { CODES = CODES.map((x) => (x.id === c.id ? c : x)); if (found) found = [c]; };

  // ---- the tries
  async function loadTries() { const r = await get("tries"), L = r.j?.tries || [];
    $("#tries").innerHTML = r.st !== 200 ? `<p class="bad">${esc(say(r))}</p>` : L.length ? `<div class="tablewrap log"><table><thead><tr><th>الوقت</th><th>الحساب</th><th>النتيجة</th><th>رقم الكود</th></tr></thead><tbody>${L.slice(0, 100).map((x) => `<tr><td>${esc(when(x.at))}</td><td><bdi>${esc(x.email)}</bdi></td><td><span class="chip ${x.result === "ok" ? "ok" : ""}">${esc(TRY[x.result] || x.result)}</span></td><td><bdi class="tag">${esc(x.code || "")}</bdi></td></tr>`).join("")}</tbody></table></div>` : '<p class="muted">ما اكو محاولات بعد.</p>'; }

  // ---- by e-mail (kept from the old page), and the admin log
  async function loadAudit() { const a = await get("audit"); $("#aud").innerHTML = `<div class="tablewrap log"><table><tbody>${(a.j?.audit || []).slice(0, 50).map((x) => `<tr><td>${esc(when(x.at))}</td><td><bdi>${esc(x.admin)}</bdi></td><td><bdi>${esc(x.action)}</bdi></td><td><bdi>${esc(x.target)}</bdi></td></tr>`).join("")}</tbody></table></div>`; }
  $("#more").addEventListener("toggle", (e) => { if (e.target.open) loadAudit(); });
  for (const f of $$("form[data-act]", root)) f.addEventListener("submit", async (e) => { e.preventDefault(); const act = f.dataset.act, b = Object.fromEntries(new FormData(f)), out = $("#admOut"); if (b.section) b.section = +b.section; if (act === "grant") b.days = b.days ? +b.days : null;
    const r = act === "user" ? await get("user?email=" + encodeURIComponent(b.email)) : await post(act, b); if (r.st !== 200) { out.textContent = say(r); return; }
    const ent = Object.entries(r.j.ent || {}).map(([s, x]) => `${SEC_NAMES[s]}: ${x.live ? (x.forever ? "مفتوح على طول" : `مفتوح لحد ${fmtDate(x.expires_at)}`) : "مقفول"}`);
    out.textContent = `${r.j.email} · ${ent.join("، ") || "ما عنده قسم مفتوح"}`; if (act !== "user") loadAudit(); });
  loadCodes(); loadTries();
}
// a CSV cell: quoted when it needs to be, and never read as a formula by a spreadsheet
const cell = (x) => { let t = String(x ?? ""); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
