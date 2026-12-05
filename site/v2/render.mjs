// Lesson / part rendering, shared by the build (prerendered public pages) and the browser (paid content fetched after sign-in).
// SECURITY: content is plain text. Everything is HTML-escaped here; the only markup in the output is what this file writes.
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const NF = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });   // one number style site-wide: Western digits
export function factText(f) {
  if (!f) return "؟";
  const v = typeof f.value === "number" ? NF.format(f.value).replace(/^-/, "−") : String(f.value);
  if (!f.unit) return v;
  return /^°|^%/.test(f.unit) ? v + f.unit : `${v} ${f.unit}`;
}
// Latin runs (terms, units, model names) go inside <bdi> so they keep their order in Arabic sentences
const LATIN = /[A-Za-z][A-Za-z0-9 .,'’/+\-–×:]*[A-Za-z0-9]|[A-Za-z]/g;
const bidi = (t) => { let o = "", last = 0; for (const m of String(t).matchAll(LATIN)) { o += esc(t.slice(last, m.index)) + `<bdi>${esc(m[0])}</bdi>`; last = m.index + m[0].length; } return o + esc(String(t).slice(last)); };
export function inline(text, facts = {}) {
  let out = ""; let last = 0;
  for (const m of String(text).matchAll(/\{\{fact:([a-z0-9_.]+)\}\}/g)) {
    out += bidi(text.slice(last, m.index)); const f = facts[m[1]];
    out += `<bdi class="fact${f && f.status !== "verified" ? " unverified" : ""}" data-k="${esc(m[1])}" title="${f ? esc(f.source_id) : ""}">${esc(factText(f))}</bdi>`;
    if (f && f.status === "needs_review") out += `<span class="nr" title="هذه القيمة قيد التحقق من مصدر منشور">قيد التحقق</span>`;
    last = m.index + m[0].length;
  }
  return out + bidi(String(text).slice(last));
}
const paras = (t, F) => String(t).split(/\n\s*\n/).map((p) => `<p>${inline(p.trim(), F).replace(/\n/g, "<br>")}</p>`).join("");
const TONE = { info: "معلومة", tip: "نصيحة", warn: "انتبه", safety: "سلامة" };
export function block(b, ctx) {
  const F = ctx.facts || {};
  switch (b.type) {
    case "text": return `${b.heading ? `<h2>${inline(b.heading, F)}</h2>` : ""}${paras(b.text, F)}`;
    case "callout": return `<aside class="callout ${esc(b.tone)}" role="note"><strong class="ct">${b.title ? inline(b.title, F) : TONE[b.tone] || ""}</strong>${paras(b.text, F)}</aside>`;
    case "steps": return `${b.title ? `<h3>${inline(b.title, F)}</h3>` : ""}<ol class="steps">${b.items.map((i) => `<li>${inline(i, F)}</li>`).join("")}</ol>`;
    case "diagram": { const has = (ctx.diagrams || new Set()).has(b.diagram);
      return `<figure class="diagram" data-d="${esc(b.diagram)}">${has ? `<img src="${esc(ctx.asset || "")}diagrams/${esc(b.diagram)}.svg" alt="${esc(b.caption)}" loading="lazy" width="640" height="360">` : `<div class="dg-soon">مخطط قيد الإعداد</div>`}<figcaption>${inline(b.caption, F)}</figcaption></figure>`; }
    case "show3d": { const names = b.parts.map((p) => ctx.partName?.(p) || p);
      return `<a class="cta show3d" href="/c172/?parts=${b.parts.map(encodeURIComponent).join(",")}${b.mode ? "&mode=" + esc(b.mode) : ""}#viewer"><span class="ic" aria-hidden="true">◎</span><span>${b.label ? inline(b.label, F) : "اعرض على الطائرة"}<small>${names.map(esc).join("، ")}</small></span></a>`; }
    case "cockpit": return `<a class="cta cockpit" href="/c172/cockpit/?hl=${b.hotspots.map(encodeURIComponent).join(",")}&panel=${esc(b.panel || "nxi")}"><span class="ic" aria-hidden="true">⌖</span><span>${b.label ? inline(b.label, F) : "اعرض في القمرة"}<small>${b.hotspots.map((h) => `<bdi>${esc(ctx.hotspotName?.(h) || h)}</bdi>`).join("، ")}</small></span></a>`;
    case "check": return `<details class="check"><summary>${inline(b.q_ar, F)}</summary><div>${paras(b.a_ar, F)}</div></details>`;
    default: return "";
  }
}
export const DISCLAIMER = "محتوى تعليمي فقط، وليس دليلاً معتمداً للصيانة أو الطيران. استخدم دائماً بيانات المصنّع الحالية للرقم التسلسلي لطائرتك وأنظمة سلطة الطيران في بلدك (مثل سلطة الطيران المدني العراقية).";
// lessonParts: the pieces of a lesson page, in page order. The legacy app (C7R) shows every piece but the quiz, which it draws in its
// own button form; lessonBody joins them all, so the v2 pages and the review book are byte-for-byte what they were.
export function lessonParts(L, ctx) {
  const F = ctx.facts || {};
  const quiz = L.quiz.map((q, i) => `<fieldset class="q" data-a="${q.answer}"><legend>${i + 1}. ${inline(q.q_ar, F)}</legend>${q.choices_ar.map((c, j) =>
    `<label><input type="radio" name="q${i}" value="${j}"> <span>${inline(c, F)}</span></label>`).join("")}<p class="why" hidden>${inline(q.explain_ar, F)}</p></fieldset>`).join("");
  const terms = (L.key_terms || []).map((t) => ctx.glossary?.[t]).filter(Boolean);
  const src = (L.sources || []).map((s) => { const S = ctx.sources?.[s.id]; return `<li>${S?.url ? `<a href="${esc(S.url)}" rel="noopener nofollow" target="_blank"><bdi>${esc(S.title || s.id)}</bdi></a>` : `<bdi>${esc(S?.title || s.id)}</bdi>`}${s.loc ? ` — <bdi>${esc(s.loc)}</bdi>` : ""}${S && !S.license.startsWith("us-gov") ? ' <small class="muted">(للحقائق فقط)</small>' : ""}</li>`; }).join("");
  return {
    objectives: `<section class="objectives"><h2>ستتعلم في هذا الدرس</h2><ul>${L.objectives_ar.map((o) => `<li>${inline(o, F)}</li>`).join("")}</ul></section>`,
    body: `<div class="lbody">${L.body.map((b) => block(b, ctx)).join("\n")}</div>`,
    terms: terms.length ? `<section class="terms"><h2>مصطلحات الدرس</h2><dl>${terms.map((g) => `<div><dt>${esc(g.ar)}</dt><dd><bdi>${esc(g.en)}</bdi>${g.status !== "approved" ? ' <small class="muted">(مقترح)</small>' : ""}</dd></div>`).join("")}</dl></section>` : "",
    quiz: `<section class="quiz"><h2>اختبر نفسك</h2><form class="quizf">${quiz}<button type="submit" class="btn">صحّح إجاباتي</button><output class="score" aria-live="polite"></output></form></section>`,
    review: (L.needs_review || []).length ? `<section class="review"><h2>قيد التحقق <small>(${L.needs_review.length})</small></h2><p class="muted">هذه النقاط تنتظر مراجعة مهندس أو طيار مؤهل قبل اعتمادها:</p><ul>${L.needs_review.map((n) => `<li>${inline(n.claim_ar, F)} <small class="muted">— <bdi>${inline(n.reason, F)}</bdi></small></li>`).join("")}</ul></section>` : "",
    sources: `<section class="sources"><h2>المصادر</h2><ul>${src}</ul></section>`,
    disclaimer: `<p class="disclaimer" role="note">${esc(DISCLAIMER)}</p>`,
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
