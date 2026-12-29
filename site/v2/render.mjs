// Lesson / part rendering, shared by the build (prerendered public pages) and the browser (paid content fetched after sign-in).
// SECURITY: content is plain text. Everything is HTML-escaped here; the only markup in the output is what this file writes.
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const NF = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });   // one number style site-wide: Western digits
// a year (a whole number from 1900 to 2100 with no unit: nxi.since, cockpit.aoa_since, …) keeps its four digits, never «2,017»
const isYear = (f) => !f.unit && Number.isInteger(f.value) && f.value >= 1900 && f.value <= 2100;
// en: the English text's value (inline's third argument). A fact whose value or unit is words, not a number (esp.introduced «2019 أو
// 2020»), carries its English as value_en / unit_en (content/facts, validate:content requires them where an English text cites it)
export function factText(f, en = false) {
  if (!f) return "؟";
  if (en && (f.value_en != null || f.unit_en != null)) f = { ...f, value: f.value_en ?? f.value, unit: f.unit_en ?? f.unit };
  const v = typeof f.value === "number" ? (isYear(f) ? String(f.value) : NF.format(f.value).replace(/^-/, "−")) : String(f.value);
  if (!f.unit) return v;
  return /^°|^%/.test(f.unit) ? v + f.unit : `${v} ${f.unit}`;
}
// English (the legacy app's English mode, src/js/186l and 186j): ctx.lang === "en" (inline's third argument: en) gives the same pieces
// with their own words in English; the lesson's text arrives in English from the caller (each Arabic field swapped for its *_en sibling).
// Without it every output is byte-for-byte what it was (the v2 pages, the review book).
const EN = { tone: { info: "Info", tip: "Tip", warn: "Caution", safety: "Safety" }, soon: "Diagram in preparation", show3d: "Show on the aircraft", cockpit: "Show in the cockpit",
  objectives: "In this lesson you will learn", terms: "Lesson terms (English · Arabic)", proposed: "(proposed)", quiz: "Test yourself", grade: "Check my answers",
  review: "Being checked", reviewNote: "These points are waiting for a qualified engineer or pilot to review them:", sources: "Sources", factsOnly: "(facts only)",
  nr: "being checked", nrTitle: "This value is being checked against a published source" };
// Latin runs (terms, units, model names) go inside <bdi> so they keep their order in Arabic sentences (English text needs none). A run may
// start with its digits: with the digits left outside, «172S» was shown as «S172» and «14 CFR 21.31» as «CFR 21.31 14»
const LATIN = /(?:[0-9]+(?:[.,:/+–\-][0-9]+)*[ \-]?)?[A-Za-z][A-Za-z0-9 .,'’/+\-–×:]*[A-Za-z0-9]|(?:[0-9]+(?:[.,:/+–\-][0-9]+)*[ \-]?)?[A-Za-z]/g;
const bidi = (t, en) => { if (en) return esc(t); let o = "", last = 0; for (const m of String(t).matchAll(LATIN)) { o += esc(t.slice(last, m.index)) + `<bdi>${esc(m[0])}</bdi>`; last = m.index + m[0].length; } return o + esc(String(t).slice(last)); };
export function inline(text, facts = {}, en = false) {
  let out = ""; let last = 0;
  for (const m of String(text).matchAll(/\{\{fact:([a-z0-9_.]+)\}\}/g)) {
    out += bidi(text.slice(last, m.index), en); const f = facts[m[1]];
    out += `<bdi class="fact${f && f.status !== "verified" ? " unverified" : ""}" data-k="${esc(m[1])}" title="${f ? esc(f.source_id) : ""}">${esc(factText(f, en))}</bdi>`;
    if (f && f.status === "needs_review") out += en ? `<span class="nr" title="${EN.nrTitle}">${EN.nr}</span>` : `<span class="nr" title="هذه القيمة قيد التحقق من مصدر منشور">قيد التحقق</span>`;
    last = m.index + m[0].length;
  }
  return out + bidi(String(text).slice(last), en);
}
const paras = (t, F, en) => String(t).split(/\n\s*\n/).map((p) => `<p>${inline(p.trim(), F, en).replace(/\n/g, "<br>")}</p>`).join("");
const TONE = { info: "معلومة", tip: "نصيحة", warn: "انتبه", safety: "سلامة" };
export function block(b, ctx) {
  const F = ctx.facts || {}, en = ctx.lang === "en", I = (t) => inline(t, F, en), sep = en ? ", " : "، ";
  switch (b.type) {
    case "text": return `${b.heading ? `<h2>${I(b.heading)}</h2>` : ""}${paras(b.text, F, en)}`;
    case "callout": return `<aside class="callout ${esc(b.tone)}" role="note"><strong class="ct">${b.title ? I(b.title) : (en ? EN.tone : TONE)[b.tone] || ""}</strong>${paras(b.text, F, en)}</aside>`;
    case "steps": return `${b.title ? `<h3>${I(b.title)}</h3>` : ""}<ol class="steps">${b.items.map((i) => `<li>${I(i)}</li>`).join("")}</ol>`;
    case "diagram": { const has = (ctx.diagrams || new Set()).has(b.diagram);
      return `<figure class="diagram" data-d="${esc(b.diagram)}">${has ? `<img src="${esc(ctx.asset || "")}diagrams/${esc(b.diagram)}.svg" alt="${esc(b.caption)}" loading="lazy" width="640" height="360">` : `<div class="dg-soon">${en ? EN.soon : "مخطط قيد الإعداد"}</div>`}<figcaption>${I(b.caption)}</figcaption></figure>`; }
    case "show3d": { const names = b.parts.map((p) => ctx.partName?.(p) || p);
      return `<a class="cta show3d" href="/c172/?parts=${b.parts.map(encodeURIComponent).join(",")}${b.mode ? "&mode=" + esc(b.mode) : ""}#viewer"><span class="ic" aria-hidden="true">◎</span><span>${b.label ? I(b.label) : en ? EN.show3d : "اعرض على الطائرة"}<small>${names.map(esc).join(sep)}</small></span></a>`; }
    case "cockpit": return `<a class="cta cockpit" href="/?ac=c172&tab=ckpt&hl=${b.hotspots.map(encodeURIComponent).join(",")}&panel=${esc(b.panel || "nxi")}"><span class="ic" aria-hidden="true">⌖</span><span>${b.label ? I(b.label) : en ? EN.cockpit : "اعرض في القمرة"}<small>${b.hotspots.map((h) => `<bdi>${esc(ctx.hotspotName?.(h) || h)}</bdi>`).join(sep)}</small></span></a>`;
    case "check": return `<details class="check"><summary>${I(b.q_ar)}</summary><div>${paras(b.a_ar, F, en)}</div></details>`;
    // a motion (tools/SPEC.md): the title and the steps as text; site/v2/motion/player.js turns the figure into the stage with its slider
    case "motion": return `<figure class="motion" data-motion="${esc(b.scene)}" data-kind="${esc(b.kind)}"><figcaption>${I(b.caption)}</figcaption><ol class="mo-steps">${b.steps.map((s) => `<li data-at="${+s.at || 0}"${+s.show ? ` data-show="${+s.show}"` : ""}>${I(s.text)}</li>`).join("")}</ol></figure>`;
    default: return "";
  }
}
export const DISCLAIMER = "محتوى تعليمي فقط، وليس دليلاً معتمداً للصيانة أو الطيران. استخدم دائماً بيانات المصنّع الحالية للرقم التسلسلي لطائرتك وأنظمة سلطة الطيران في بلدك (مثل سلطة الطيران المدني العراقية).";
export const DISCLAIMER_EN = "Educational content only, not an approved maintenance or flight manual. Always use the manufacturer's current data for your aircraft's serial number and the rules of your country's aviation authority (such as the Iraqi Civil Aviation Authority).";
// a part whose card says place_approx: the mark in the free part of the page, and the line under «مكانها» (the app says the same in both languages, 186j C7C_TXT)
export const PLACE_APPROX = "الموقع تقريبي", PLACE_APPROX_WHY = "مكانها على المجسّم تقريبي إلى أن تصل صورة من الطائرة.";
export const approxChip = (on) => (on ? `<span class="chip draft">${PLACE_APPROX}</span>` : ""), approxNote = (on) => (on ? `<p class="muted">${approxChip(on)} ${PLACE_APPROX_WHY}</p>` : "");
export const BLOCKS = ["text", "callout", "steps", "diagram", "show3d", "cockpit", "check", "motion"];   // the block types above (validate:content refuses any other)
// lessonParts: the pieces of a lesson page, in page order. The legacy app (C7R) shows every piece but the quiz, which it draws in its
// own button form; lessonBody joins them all, so the v2 pages and the review book are byte-for-byte what they were.
export function lessonParts(L, ctx) {
  const F = ctx.facts || {}, en = ctx.lang === "en", I = (t) => inline(t, F, en), T = (ar, e) => (en ? e : ar);
  const quiz = L.quiz.map((q, i) => `<fieldset class="q" data-a="${q.answer}"><legend>${i + 1}. ${I(q.q_ar)}</legend>${q.choices_ar.map((c, j) =>
    `<label><input type="radio" name="q${i}" value="${j}"> <span>${I(c)}</span></label>`).join("")}<p class="why" hidden>${I(q.explain_ar)}</p></fieldset>`).join("");
  const terms = (L.key_terms || []).map((t) => ctx.glossary?.[t]).filter(Boolean);
  const src = (L.sources || []).map((s) => { const S = ctx.sources?.[s.id], t = (en && S?.title_en) || S?.title || s.id; return `<li>${S?.url ? `<a href="${esc(S.url)}" rel="noopener nofollow" target="_blank"><bdi>${esc(t)}</bdi></a>` : `<bdi>${esc(t)}</bdi>`}${s.loc ? ` — <bdi>${esc(s.loc)}</bdi>` : ""}${S && !S.license.startsWith("us-gov") ? ` <small class="muted">${T("(للحقائق فقط)", EN.factsOnly)}</small>` : ""}</li>`; }).join("");
  // the terms in English: the English term, then its Arabic (a glossary for the Arabic reader, marked lang="ar")
  const term = (g) => (en ? `<div><dt>${esc(g.en)}</dt><dd><span lang="ar" dir="rtl">${esc(g.ar)}</span>` : `<div><dt>${esc(g.ar)}</dt><dd><bdi>${esc(g.en)}</bdi>`) + `${g.status !== "approved" ? ` <small class="muted">${T("(مقترح)", EN.proposed)}</small>` : ""}</dd></div>`;
  return {
    objectives: `<section class="objectives"><h2>${T("ستتعلم في هذا الدرس", EN.objectives)}</h2><ul>${L.objectives_ar.map((o) => `<li>${I(o)}</li>`).join("")}</ul></section>`,
    body: `<div class="lbody">${L.body.filter((b, i) => !(b.type === "diagram" && !(ctx.diagrams || new Set()).has(b.diagram) && [L.body[i - 1], L.body[i + 1]].some((x) => x?.type === "motion"))).map((b) => block(b, ctx)).join("\n")}</div>`,
    terms: terms.length ? `<section class="terms"><h2>${T("مصطلحات الدرس", EN.terms)}</h2><dl>${terms.map(term).join("")}</dl></section>` : "",
    quiz: `<section class="quiz"><h2>${T("اختبر نفسك", EN.quiz)}</h2><form class="quizf">${quiz}<button type="submit" class="btn">${T("صحّح إجاباتي", EN.grade)}</button><output class="score" aria-live="polite"></output></form></section>`,
    // the claims alone: the reason beside each one is the authors' working note (file names, fact keys), read in the content file, not by a student.
    // the reviewer notes stay Arabic (needs_review is not translated): in English they are marked lang="ar"
    review: (L.needs_review || []).length ? `<section class="review"><h2>${T("قيد التحقق", EN.review)} <small>(${L.needs_review.length})</small></h2><p class="muted">${T("هذه النقاط تنتظر مراجعة مهندس أو طيار مؤهل قبل اعتمادها:", EN.reviewNote)}</p><ul${en ? ' lang="ar" dir="rtl"' : ""}>${L.needs_review.map((n) => `<li>${inline(n.claim_ar, F)}</li>`).join("")}</ul></section>` : "",
    sources: `<section class="sources"><h2>${T("المصادر", EN.sources)}</h2><ul>${src}</ul></section>`,
    disclaimer: `<p class="disclaimer" role="note">${esc(T(DISCLAIMER, DISCLAIMER_EN))}</p>`,
  };
}
export const LESSON_PARTS = ["objectives", "body", "terms", "quiz", "review", "sources", "disclaimer"];
export function lessonBody(L, ctx) {
  const P = lessonParts(L, ctx);
  return LESSON_PARTS.map((k) => P[k]).join("\n");
}
// where the account page goes after a sign-in: only a path on this site. ?next= comes from the link, and a browser reads
// "/\evil.example" or "/<tab>/evil.example" as another host, so the address is resolved and its origin compared (security review L1).
export function safeNext(next, origin) {
  try { const u = new URL(String(next || ""), origin); return next && u.origin === new URL(origin).origin ? u.pathname + u.search + u.hash : "/account/"; } catch { return "/account/"; }
}
