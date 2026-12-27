#!/usr/bin/env node
// The owner's review copy for Claude (NOT the website): dist/review/index.html is one page with every Cessna 172 lesson (drafts
// included) and the 100 part cards in full, in the site's own look; dist/review/c172.html is the new Cessna 172 3D viewer (site/v2/viewer,
// three r187, the 100 named parts) working with no server: one inline script, the fonts, the styles and the data inline, not one request
// to any host; dist/review/atlas.html is the airliner app (the Claude copy, dist/aircraft-atlas.html, which ./build.sh makes), told by
// window.BIRJIS_C172 to open c172.html and index.html from its section-1 Home card. atlas.html also carries, after the app's script, the
// Cessna 172's paid text for the app itself (BIRJIS_C172.full plus window.BIRJIS_C172_REVIEW = {lessons, parts, ckmodes}, each a {n,z}
// raw-deflate + base64 payload, copied into the app's C7_INLINE): the 200 lessons with their facts, glossary terms and sources, the 100
// detailed part cards, and the cockpit's subscriber mode texts, so the Lessons, Parts and Cockpit tabs show them in this copy only
// (src/js 186j/186k/186l, c7State "inline"; the name BIRJIS_C172_REVIEW never appears in src/). It holds paid content,
// so it is published only as a private Claude artifact for review and never goes to dist/site (Netlify). The cockpit, Meyslon and
// payments need the server: they are reviewed on the Netlify deploy preview instead.
// Links between the pages: index.html#E001 (a lesson), index.html#part-<id with - for _> (a part card), c172.html#parts=a,b&mode=xray
// (parts lit on the plane; the hash, not ?parts=, because only the hash never reaches the server that hosts the copy).
// It also writes dist/app/, the PUBLIC Claude copy of the app (the owner's shared link, 2026-12-04: "the app + the Cessna model, the
// lessons as titles only"): index.html is the airliner app, c172.html the same viewer, lessons.html the 200 lesson titles and the 100
// part names. No lesson text, no part card, no draft status, no report: only what the website shows to a visitor (the viewer's names
// and functions are the site's own /c172/ data). tests/review_book_test.js checks that nothing paid reaches dist/app.
// And dist/claude/, the full copy for the owner (2026-12-22, sent to them as HTML files; published nowhere): four pages that open from a
// folder or as one Claude artifact. index.html is the app with the Cessna's own text (as atlas.html), c172.html the viewer, lessons.html
// the review copy's lessons and cards, and flight.html the live cockpit and the flight game (site/v2/flight, the site's own code) with no
// server: the two answers it asks for (who is signed in, the paid mode texts) come from the page itself. It holds the paid content, open:
// it never goes to dist/site or dist/app, and to a link only when the owner says so.
// Run: node tools/pages/review_book.mjs   (after npm run build; tests/review_book_test.js checks the result)
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import crypto from "node:crypto"; import vm from "node:vm"; import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { esc, lessonBody, inline, DISCLAIMER } from "../../site/v2/render.mjs";
import { flightData } from "./flight_data.mjs";
import { sceneFacts } from "../../site/v2/motion/page.js";
import { CORE as MO_CORE, scenePacks, scenesByModule } from "../motion/pack.mjs";
import { loadFacts, factOut, loadGlossary, loadLessons, loadParts, loadCockpitModes, cockpitModesPayload } from "./paid.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), OUT = path.join(ROOT, "dist/review");
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const NOTICE = "للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة";
const byUnit = (L) => L.sort((a, b) => a.module.slice(1) - b.module.slice(1)), CAT = { engineer: byUnit(rd("content/catalog/engineer.json")), pilot: byUnit(rd("content/catalog/pilot.json")) }, PCAT = rd("content/catalog/parts.json").parts;
const FACTS = Object.fromEntries(loadFacts().map((f) => [f.key, f])), GLOSS = Object.fromEntries(loadGlossary().map((g) => [g.id, g]));
const LESSONS = Object.fromEntries(loadLessons().map((l) => [l.id, l])), PARTS = Object.fromEntries(loadParts().map((p) => [p.id, p]));
const SOURCES = Object.fromEntries(rd("content/sources.json").map((s) => [s.id, { title: s.title, url: s.url, license: s.license, ...(s.title_en ? { title_en: s.title_en } : {}) }]));
const partName = Object.fromEntries(PCAT.map((p) => [p.id, p.name_ar]));
const ctx = { facts: FACTS, glossary: GLOSS, sources: SOURCES, diagrams: new Set(), asset: "", partName: (p) => partName[p] };
const TRACK = { engineer: "مسار المهندس", pilot: "مسار الطيار" }, LEVEL = { beginner: "مبتدئ", intermediate: "متوسط", advanced: "متقدم" };
const STATUS = { draft: "مسودة", needs_review: "قيد المراجعة", reviewed: "تمت مراجعته", published: "منشور" };
const pid = (id) => "part-" + id.replace(/_/g, "-");   // a view name is letters, digits and hyphens only
const fix = (html) => html   // the links of the site become places in this copy; what needs the server says so
  .replace(/href="\/c172\/\?parts=([^"&#]+)(?:&(?:amp;)?mode=([a-z]+))?[^"]*"/g, (_, p, m) => `href="c172.html#parts=${esc(p)}${m ? "&amp;mode=" + m : ""}"`)
  .replace(/href="\/c172\/cockpit\/\?[^"]*"/g, 'role="link" aria-disabled="true" title="القمرة التفاعلية تعمل في الموقع نفسه (معاينة Netlify)"');
const counts = { lessons: 0, drafts: 0, parts: 0, nr: 0 };

// ---------- lessons
const arts = [], lists = { engineer: [], pilot: [], parts: [] };
for (const t of ["engineer", "pilot"]) {
  let mod = "";
  CAT[t].forEach((c, i) => {
    const L = LESSONS[c.id], prev = CAT[t][i - 1], next = CAT[t][i + 1];
    if (c.module !== mod) { mod = c.module; lists[t].push(`<li class="grp"><bdi>${esc(c.module)}</bdi> · ${esc(c.module_title_ar)}</li>`); }
    lists[t].push(`<li><a href="#${c.id}"><span class="id">${c.id}</span><span class="t">${esc(c.title_ar)} <small class="muted"><bdi>${esc(c.title_en)}</bdi></small></span>${L ? `<span class="chip${L.status === "draft" ? " draft" : ""}">${STATUS[L.status] || esc(L.status)}</span>` : '<span class="chip lock">غير مكتوب</span>'}</a></li>`);
    if (!L) { arts.push(`<article class="lesson" data-v="${c.id}" hidden><h1>${esc(c.title_ar)}</h1><p class="muted">هذا الدرس لم يُكتب بعد.</p></article>`); return; }
    counts.lessons++; if (L.status === "draft") counts.drafts++; counts.nr += (L.needs_review || []).length;
    const meta = [TRACK[t], `<bdi>${esc(c.module)}</bdi> · ${esc(c.module_title_ar)}`, LEVEL[L.level] || esc(L.level), `${L.duration_min} دقيقة`, ...(L.ata || []).map((a) => `<bdi>ATA ${esc(a)}</bdi>`), ...(L.acs || []).map((a) => `<bdi>ACS ${esc(a)}</bdi>`)];
    arts.push(`<article class="lesson" data-v="${c.id}" hidden>
<p class="crumbs"><a href="#">الفهرس</a> / ${TRACK[t]} / <bdi>${c.id}</bdi></p>
<h1>${esc(c.title_ar)}</h1><p class="en"><bdi>${esc(c.title_en)}</bdi> · <bdi>${c.id}</bdi></p>
${L.status === "draft" ? '<p><span class="badge-draft">مسودة قيد المراجعة</span></p>' : ""}
<div class="meta">${meta.map((m) => `<span class="chip">${m}</span>`).join("")}</div>
<p class="lead">${esc(L.summary_ar)}</p>
${fix(lessonBody(L, ctx))}
<nav class="toolbar" aria-label="التنقل بين الدروس">${prev ? `<a class="btn ghost" href="#${prev.id}"><span aria-hidden="true">→</span> السابق: <bdi>${prev.id}</bdi></a>` : ""}<a class="btn ghost" href="#">الفهرس</a>${next ? `<a class="btn ghost" href="#${next.id}">التالي: <bdi>${next.id}</bdi> <span aria-hidden="true">←</span></a>` : ""}</nav>
</article>`);
  });
}

// ---------- parts (the same card the site shows to a subscriber, common.js partPage)
let grp = "";
PCAT.forEach((c, i) => {
  const P = PARTS[c.id], F = FACTS, li = (a) => (a || []).map((x) => `<li>${inline(x, F)}</li>`).join(""), prev = PCAT[i - 1], next = PCAT[i + 1];
  if (c.group !== grp) { grp = c.group; lists.parts.push(`<li class="grp"><bdi>${esc(c.group)}</bdi> · ${esc(c.group_title_ar)}</li>`); }
  lists.parts.push(`<li><a href="#${pid(c.id)}"><span class="id">${String(c.no).padStart(3, "0")}</span><span class="t">${esc(c.name_ar)} <small class="muted"><bdi>${esc(c.name_en)}</bdi></small></span><span class="chip"><bdi>ATA ${esc(c.ata)}</bdi></span></a></li>`);
  if (P) { counts.parts++; counts.nr += (P.needs_review || []).length; }
  arts.push(`<article class="lesson" data-v="${pid(c.id)}" hidden>
<p class="crumbs"><a href="#">الفهرس</a> / القطع / ${c.no} من ${PCAT.length}</p>
<h1>${esc(c.name_ar)}</h1><p class="en"><bdi>${esc(c.name_en)}</bdi> · <bdi>ATA ${esc(c.ata)}</bdi> · القطعة ${c.no} من ${PCAT.length}</p>
<div class="meta"><span class="chip">${esc(c.group_title_ar.replace(/،.*$/, ""))}</span>${c.schematic ? '<span class="chip">تخطيطي (داخلية)</span>' : ""}${c.verify ? '<span class="chip draft">قيد التحقق</span>' : ""}</div>
<a class="cta show3d" href="c172.html#parts=${esc(c.id)}"><span class="ic" aria-hidden="true">◎</span><span>اعرضها على الطائرة<small>${esc(c.name_ar)}</small></span></a>
${!P ? '<p class="muted">البطاقة التفصيلية لم تُكتب بعد.</p>' : `${P.status !== "published" && P.status !== "reviewed" ? '<p><span class="badge-draft">مسودة قيد المراجعة</span></p>' : ""}
${P.function_ar ? `<p class="lead">${inline(P.function_ar, F)}</p>` : ""}
<h2>الوصف</h2>${String(P.description_ar).split(/\n\s*\n/).map((x) => `<p>${inline(x, F)}</p>`).join("")}
<h2>مكانها</h2><p>${inline(P.location_ar, F)}</p>
${P.inspection_ar?.length ? `<h2>نقاط الفحص (للمهندس)</h2><ul>${li(P.inspection_ar)}</ul>` : ""}${P.pilot_notes_ar?.length ? `<h2>ملاحظات الطيار</h2><ul>${li(P.pilot_notes_ar)}</ul>` : ""}
${P.materials_ar?.length ? `<h2>المواد</h2><ul>${li(P.materials_ar)}</ul>` : ""}${P.fasteners_ar?.length ? `<h2>المثبتات</h2><ul>${li(P.fasteners_ar)}</ul>` : ""}
${P.related?.length ? `<h2>قطع ذات صلة</h2><p class="chips">${P.related.map((x) => `<a class="chip" href="#${pid(x)}">${esc(partName[x] || x)}</a>`).join("")}</p>` : ""}
${P.lessons?.length ? `<h2>في الدروس</h2><p class="chips">${P.lessons.map((x) => `<a class="chip" href="#${esc(x)}"><bdi>${esc(x)}</bdi></a>`).join("")}</p>` : ""}
${P.needs_review?.length ? `<section class="review"><h2>قيد التحقق</h2><ul>${P.needs_review.map((n) => `<li>${inline(n.claim_ar, F)}</li>`).join("")}</ul></section>` : ""}`}
<p class="disclaimer">${esc(DISCLAIMER)}</p>
<nav class="toolbar" aria-label="التنقل بين القطع">${prev ? `<a class="btn ghost" href="#${pid(prev.id)}"><span aria-hidden="true">→</span> السابقة</a>` : ""}<a class="btn ghost" href="#">الفهرس</a>${next ? `<a class="btn ghost" href="#${pid(next.id)}">التالية <span aria-hidden="true">←</span></a>` : ""}</nav>
</article>`);
});

// ---------- the final report (docs/FINAL-REPORT.md) as a view: a small Markdown subset, every text escaped
function mdInline(t) { return esc(t).replace(/`([^`]+)`/g, (_, c) => `<code dir="ltr">${c}</code>`).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>")
  .replace(/https:\/\/[^\s<)،]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener"><bdi>${u}</bdi></a>`); }
function md(src) {
  const out = []; const stack = []; let para = [];
  const flush = () => { if (para.length) { out.push(`<p>${mdInline(para.join(" "))}</p>`); para = []; } };
  const close = (depth) => { while (stack.length > depth) out.push(`</li></${stack.pop()}>`); };
  for (const line of src.split("\n")) {
    const h = line.match(/^(#{1,3}) (.*)$/), li = line.match(/^( *)([-*]|\d+\.) (.*)$/), q = line.match(/^> ?(.*)$/);
    if (h) { flush(); close(0); out.push(`<h${h[1].length + 1}>${mdInline(h[2])}</h${h[1].length + 1}>`); continue; }
    if (li) { flush(); const depth = Math.floor(li[1].length / 2) + 1, tag = /\d/.test(li[2]) ? "ol" : "ul";
      if (stack.length < depth) { out.push(`<${tag}><li>`); stack.push(tag); } else { close(depth); out.push("</li><li>"); }
      out.push(mdInline(li[3])); continue; }
    if (q) { flush(); close(0); out.push(`<aside class="callout info" role="note">${mdInline(q[1])}</aside>`); continue; }
    if (!line.trim()) { flush(); continue; }
    if (stack.length && /^ +\S/.test(line)) { out.push(" " + mdInline(line.trim())); continue; }
    close(0); para.push(line.trim());
  }
  flush(); close(0); return out.join("\n");
}
const REPORT = fs.existsSync(path.join(ROOT, "docs/FINAL-REPORT.md")) ? md(fs.readFileSync(path.join(ROOT, "docs/FINAL-REPORT.md"), "utf8")) : "";
if (REPORT) arts.unshift(`<article class="lesson" data-v="report" hidden><p class="crumbs"><a href="#">الفهرس</a> / التقرير النهائي</p>${REPORT}<nav class="toolbar"><a class="btn ghost" href="#">الفهرس</a></nav></article>`);

// ---------- the page
const font = (f) => "data:font/woff2;base64," + fs.readFileSync(path.join(ROOT, "dist/site/vendor/fonts", f)).toString("base64");
const AR = "U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC", LA = "U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+2122,U+2190-2193,U+2212";
const faces = [400, 700].flatMap((w) => [["arabic", AR], ["latin", LA]].map(([s, u]) => `@font-face{font-family:'IBM Plex Sans Arabic';font-weight:${w};font-display:swap;src:url(${font(`ibm-plex-sans-arabic-${s}-${w}-normal.woff2`)}) format('woff2');unicode-range:${u}}`))
  .concat(`@font-face{font-family:'IBM Plex Mono';font-weight:400;font-display:swap;src:url(${font("ibm-plex-mono-latin-400-normal.woff2")}) format('woff2')}`).join("\n");
const css = fs.readFileSync(path.join(ROOT, "site/v2/base.css"), "utf8");
const n = (x) => new Intl.NumberFormat("en-US").format(x);
const RV_CSS = `body{min-height:0}
.rv-top{position:sticky;top:env(safe-area-inset-top,0px);z-index:5;background:var(--bg2);border-block-end:1px solid var(--line)}
body::before{content:"";position:fixed;inset:0 0 auto;height:env(safe-area-inset-top,0px);z-index:10;background:var(--bg2)}
.rv-in{max-width:var(--max);margin-inline:auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.rv-top .rv-in{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding-block:10px}
.rv-brand{font-weight:700;color:var(--ink);text-decoration:none;font-size:18px}.rv-brand small{color:var(--accent);font-weight:400;font-size:13px;margin-inline-start:6px}
.rv-note{margin:0;color:var(--muted);font-size:13px;flex:1 1 220px;min-width:0}
main.rv-in{padding-block:20px 48px;display:block}
.rv-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:14px 0 18px}
.rv-stats div{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:10px 14px}
.rv-stats b{display:block;font-family:var(--mono);font-size:24px;color:var(--accent);font-variant-numeric:tabular-nums}.rv-stats span{color:var(--muted);font-size:13px}
.rv-tabs{display:flex;flex-wrap:wrap;gap:8px;margin-block:8px 12px}
.rv-tabs button,.rv-tabs a{font:inherit;font-size:15px;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:6px 14px;cursor:pointer;text-decoration:none}
.rv-tabs [aria-selected="true"]{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.rv-list{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.rv-list .grp{margin-block:14px 4px;color:var(--accent);font-weight:700;font-size:14px}
.rv-list a{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:10px;background:var(--panel);border:1px solid var(--line);color:var(--ink);text-decoration:none}
.rv-list a:hover{border-color:var(--accent)}
.rv-list .id{font-family:var(--mono);color:var(--muted);font-size:13px;min-width:3.6em}.rv-list .t{flex:1;min-width:0}
.chip.draft{color:var(--warn);border-color:rgba(224,166,66,.5)}
.crumbs{color:var(--muted);font-size:13px;margin:0 0 6px}
a[aria-disabled="true"]{opacity:.7;cursor:default}
[data-v="report"] a,[data-v="report"] code{overflow-wrap:anywhere;word-break:break-word}
.rv-app{display:flex;flex-wrap:wrap;gap:12px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:12px 16px;margin-block:8px 18px}
.rv-app p{margin:0;flex:1 1 260px;min-width:0;color:var(--muted);font-size:14px}`;
// the lessons' motions (site/v2/motion, tools/SPEC.md): the 2D scenes run in this copy, a 3D one points to the app. The player is one script and
// each scene a line of the next one (MO_SC): the Claude copy takes that one out and keeps a module's scenes beside its words (splitLessons)
const die = (m) => { throw new Error(m); };
const MO_JS = `var BJMO_FACTS=${JSON.stringify(Object.fromEntries(sceneFacts().filter((k) => FACTS[k]).map((k) => [k, factOut(FACTS[k])]))).replace(/</g, "\\u003c")};` + (await esbuild.build({ stdin: { contents: MO_CORE + 'import { mountWith } from "./site/v2/motion/mount_page.js"; export const mountMotions = (root, o) => mountWith(SCENES, root, o);', resolveDir: ROOT, loader: "js" }, bundle: true, write: false, format: "iife", globalName: "BJMO", minify: true, charset: "utf8", target: ["es2018", "chrome80", "safari14"], logLevel: "warning" })).outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const MO_SC = Object.fromEntries(Object.entries(await scenePacks("BJMO")).map(([i, t]) => [i, t.replace(/<\/script/gi, "<\\/script")])), MO_ALL = `<script>/* the scenes */\n${Object.values(MO_SC).join("\n")}\n</script>`;
const html = `<title>بيرجس: نسخة المراجعة</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="robots" content="noindex">
<style>
${faces}
${css}
/* review copy: one page, a view per hash (#E001, #P001, #part-…); the index is the start view */
${RV_CSS}
</style>
<div dir="rtl" lang="ar">
<header class="rv-top"><div class="rv-in"><a class="rv-brand" href="#">بيرجس <small>نسخة المراجعة</small></a><p class="rv-note">${NOTICE}. هذه نسخة خاصة للمالك تعرض كل المحتوى (حتى المدفوع والمسودات).</p></div></header>
<main class="rv-in" id="main">
<section data-v="index">
<h1>قسم سيسنا 172</h1>
<p class="lead">كل الدروس والقطع كما يراها الطالب بعد التفعيل، مع حالة كل درس. الأرقام بالخلفية الصفراء تأتي من جدول الحقائق، والمتقطعة منها «قيد التحقق».</p>
<div class="rv-stats">
<div><b>${n(counts.lessons)}</b><span>درساً مكتوباً من ${n(CAT.engineer.length + CAT.pilot.length)}</span></div>
<div><b>${n(counts.parts)}</b><span>بطاقة قطعة من ${n(PCAT.length)}</span></div>
<div><b>${n(counts.drafts)}</b><span>درساً بحالة مسودة (تنتظر مراجعة بشرية)</span></div>
<div><b>${n(counts.nr)}</b><span>نقطة «قيد التحقق» داخل المحتوى</span></div>
</div>
<div class="rv-app"><p>المجسّم الجديد لسيسنا 172 يشتغل هنا بلا خادم: ${n(PCAT.length)} قطعة مسمّاة، والتفكيك، والأشعة السينية، والمقطع، والأنظمة، ومختبر المحرك، والجولات الموجّهة. اضغط أي قطعة لتفتح بطاقتها هنا.</p><a class="btn" href="c172.html">افتح المجسّم ثلاثي الأبعاد (${n(PCAT.length)} قطعة)</a></div>
${REPORT ? `<div class="rv-app"><p>التقرير النهائي: شنو خلص بالأرقام، شلون تجرّبه، شنو نحتاج منك، والمخاطر الباقية.</p><a class="btn" href="#report">اقرأ التقرير النهائي</a></div>` : ""}
<div class="rv-app"><p>التطبيق القديم (سيسنا 172، المكتبة الهندسية ${n(Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, "content/legacy/lesson-class.json"), "utf8")).lessons).filter((c) => c.cls !== "hide").length)} درساً، القمرة، الطيران، ميسلون) موجود كاملاً كصفحة ثانية بهذه النسخة.</p><a class="btn" href="atlas.html">افتح التطبيق القديم</a></div>
<div class="rv-tabs" role="tablist"><button role="tab" aria-selected="true" data-for="engineer">دروس المهندس (${CAT.engineer.length})</button><button role="tab" aria-selected="false" data-for="pilot">دروس الطيار (${CAT.pilot.length})</button><button role="tab" aria-selected="false" data-for="parts">القطع (${PCAT.length})</button></div>
<p><input id="q" class="search" type="search" placeholder="ابحث بالعنوان أو الرقم…" aria-label="ابحث في الدروس والقطع" dir="auto"></p>
${["engineer", "pilot", "parts"].map((k, i) => `<ul class="rv-list" data-list="${k}"${i ? " hidden" : ""}>${lists[k].join("")}</ul>`).join("\n")}
<p class="disclaimer">${esc(DISCLAIMER)}</p>
</section>
${arts.join("\n")}
</main>
</div>
<script>${MO_JS}</script>
${MO_ALL}
<script>
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var tab="engineer";
  document.documentElement.lang="ar"; document.documentElement.dir="rtl";
  /* views are found by data-v, not id, so the browser never jumps to an anchor on its own */
  function show(){ var h=location.hash.slice(1), views=$$("main > [data-v]"), el=null;
    try{ h=decodeURIComponent(h); }catch(e){}
    views.forEach(function(v){ if(v.dataset.v===h) el=v; }); if(!el) el=views[0];
    views.forEach(function(v){ v.hidden=v!==el; }); window.scrollTo({top:0,left:0,behavior:"instant"}); fill(el); }
  /* a lesson or a card whose text is in a file of its own (the Claude copy, splitLessons): it comes when it is opened, once */
  function fill(el){ var from=el.dataset.from, art=window.BJ_ART||{}, id=el.dataset.v; if(!from){ if(window.BJMO) BJMO.mountMotions(el,{facts:BJMO_FACTS}); return; }
    if(art[id]!=null){ el.innerHTML=art[id]; delete el.dataset.from; if(!el.hidden) fill(el); return; }
    var w=$(".rv-wait",el), s=document.createElement("script"), fail=function(){ w.innerHTML='ما وصل النص. تأكد من الإنترنت. <button type="button" class="btn">حاول مرة ثانية</button>'; $("button",w).onclick=function(){ w.textContent="يفتح…"; fill(el); }; };
    s.src=from; s.onload=function(){ if((window.BJ_ART||{})[id]!=null) fill(el); else fail(); }; s.onerror=fail; document.head.appendChild(s); }
  addEventListener("hashchange",show); show();
  $$(".rv-tabs [data-for]").forEach(function(b){ b.addEventListener("click",function(){ tab=b.dataset.for;
    $$(".rv-tabs [data-for]").forEach(function(x){ x.setAttribute("aria-selected",x===b?"true":"false"); }); filter(); }); });
  function filter(){ var q=$("#q").value.trim().toLowerCase();
    $$(".rv-list").forEach(function(ul){ ul.hidden=q?false:ul.dataset.list!==tab;
      $$("li",ul).forEach(function(li){ li.hidden=!!q&&(li.classList.contains("grp")||li.textContent.toLowerCase().indexOf(q)<0); }); }); }
  $("#q").addEventListener("input",filter);
  document.addEventListener("submit",function(e){ var f=e.target.closest(".quizf"); if(!f) return; e.preventDefault(); var right=0, qs=$$(".q",f);
    qs.forEach(function(q){ var a=+q.dataset.a, pick=$("input:checked",q); $$("label",q).forEach(function(l,j){ l.classList.toggle("right",j===a); l.classList.remove("wrong"); });
      if(pick&&+pick.value!==a) pick.closest("label").classList.add("wrong"); if(pick&&+pick.value===a) right++; $(".why",q).hidden=false; });
    $(".score",f).textContent="نتيجتك: "+right+" من "+qs.length+" ("+Math.round(right/qs.length*100)+"%)"; });
})();
</script>
`;
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "index.html"), html);

// ---------- c172.html: the site's Cessna viewer (site/v2/viewer + three r187) as one inline script, with no server and no request
// The viewer needs nothing from common.js (no account, no /api call): it reads #v3d's data-parts and keeps its quality and the parts
// seen in localStorage (guarded). Its links point at this copy's views (window.BIRJIS_VIEWER_LINKS); the cockpit and Meyslon need the site.
const built = await esbuild.build({ entryPoints: [path.join(ROOT, "site/v2/viewer/main.js")], bundle: true, write: false, format: "iife", minify: true, target: ["es2020", "chrome80", "safari14"],
  alias: { three: path.join(ROOT, "node_modules/three-v2/build/three.module.js") }, legalComments: "eof", logLevel: "warning" });
const js = built.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");   // never ends the inline <script> early (inside JS text "<\/" is "</")
if (/<!--/.test(js) || /\bimport\s*\(/.test(js)) throw new Error("review book: the viewer bundle has <!-- or a dynamic import left; it must be one self-contained script");
const v2dir = path.join(ROOT, "dist/site/v2"), dataDir = fs.existsSync(v2dir) ? fs.readdirSync(v2dir).filter((d) => fs.existsSync(path.join(v2dir, d, "site-data.js"))) : [];
if (dataDir.length !== 1) throw new Error("review book: expected one dist/site/v2/<hash>/site-data.js (run npm run build)");
const siteData = fs.readFileSync(path.join(v2dir, dataDir[0], "site-data.js"), "utf8").replace(/</g, "\\u003c") + 'window.BIRJIS_ASSET="";';   // the site's own data (build.mjs); "<" only occurs inside its strings
/* the viewer page; o: the header's brand and note, the toolbar, where a part of the text list goes, the viewer's links (BIRJIS_VIEWER_LINKS)
   and the line under the viewer. The review copy and the public copy differ only in these. */
const c172Page = (o) => `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>بيرجس: مجسّم سيسنا 172</title>
<meta name="robots" content="noindex">
<style>
${faces}
${css}
${RV_CSS}
.rv-c7{width:100%;box-sizing:border-box}   /* a flex item of body with auto margins would shrink to its content */
.rv-c7 h1{margin-block:4px 6px}.rv-c7 .lead{margin-block:0 4px}
.rv-c7 .viewer{margin-block:8px 16px}
</style>
</head>
<body>
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>
<header class="rv-top"><div class="rv-in">${o.brand}<p class="rv-note">${o.note}</p></div></header>
<main class="rv-in rv-c7" id="main">
<h1>مجسّم سيسنا 172 ثلاثي الأبعاد</h1>
<p class="lead">${n(PCAT.length)} قطعة مسمّاة: اضغط أي جزء لتعرف اسمه ووظيفته${o.cardLead}. الشريط فيه التفكيك، وداخل الطائرة، والمقطع، والحركات، وتدفق الهواء، ومختبر المحرك، و«⋯» للأنظمة والجولات واختيار قطعة.</p>
<div class="toolbar">${o.nav}</div>
<section id="viewer" class="viewer" aria-label="مجسّم سيسنا 172 ثلاثي الأبعاد"><div id="v3d" class="v3d" data-autostart data-parts="${esc(JSON.stringify(PCAT.map((p) => [p.id, p.name_ar, p.name_en, p.ata, p.group, p.schematic, PARTS[p.id]?.function_ar?.replace(/\{\{[^}]+\}\}/g, "") || ""])))}">
<div class="poster"><p class="muted" style="text-align:center">نموذج تعليمي تخطيطي · اسحب للتدوير · اضغط على أي جزء</p><p style="text-align:center"><button class="btn" id="v3dStart">ابدأ العرض ثلاثي الأبعاد</button></p></div></div>
<details class="mod"><summary>قائمة القطع (بديل نصي للمجسّم)</summary><ul class="items rv-list">${PCAT.map((p) => `<li><a href="${o.partHref(p)}"><span class="id">${String(p.no).padStart(3, "0")}</span><span class="t">${esc(p.name_ar)} <small class="muted"><bdi>${esc(p.name_en)}</bdi></small></span>${p.schematic ? '<span class="chip">تخطيطي</span>' : ""}</a></li>`).join("")}</ul></details>
<p class="muted" style="font-size:13px">${o.foot}</p></section>
<p class="disclaimer">${esc(DISCLAIMER)}</p>
</main>
<script>${siteData}${o.links}</script>
<script>${js}</script>
</body>
</html>
`;
const c172 = c172Page({
  brand: '<a class="rv-brand" href="index.html">بيرجس <small>نسخة المراجعة</small></a>', note: `${NOTICE}. مجسّم سيسنا 172 يشتغل هنا بلا خادم.`, cardLead: " وتفتح بطاقته",
  nav: '<a class="btn ghost" href="index.html">دروس المهندس والطيار والقطع</a><a class="btn ghost" href="atlas.html">التطبيق القديم</a>',
  partHref: (p) => `index.html#${pid(p.id)}`,
  links: 'window.BIRJIS_VIEWER_LINKS={part:function(id){return "index.html#part-"+String(id).replace(/_/g,"-")},lesson:function(id){return "index.html#"+id},ask:null,cockpit:null};',
  foot: "المجسّم أصلي مرسوم بالكود لبيرجس (بلا شعارات). القطع الداخلية مرسومة تخطيطياً للتعليم. القمرة التفاعلية واسأل ميسلون تشتغل بالموقع نفسه (معاينة Netlify)." });
fs.writeFileSync(path.join(OUT, "c172.html"), c172);

const atlas = path.join(ROOT, "dist/aircraft-atlas.html");
// ---------- the app's own Cessna text, for atlas.html ONLY (never dist/app, dist/site or dist/aircraft-atlas.html). The shapes are the
// server's: a lesson as /api/lesson/1/<id> gives it, with shared facts / glossary / sources maps (186l c7lInline); the part cards with the
// facts they use (186j c7PartInline); the cockpit modes as paid.mjs bundles them for /api/cockpit/1 (186k ck7Inline). Each one is a {n,z}
// raw-deflate + base64 payload (n = the JSON's byte count, opened once by the app's dlrUnz), the form tests/lib/leak.cjs opens, so the
// tripwires would see it if it ever reached a public copy.
const usedFacts = (docs) => { const k = new Set(); for (const m of JSON.stringify(docs).matchAll(/\{\{fact:([a-z0-9_.]+)\}\}/g)) k.add(m[1]);
  return Object.fromEntries([...k].filter((x) => FACTS[x]).sort().map((x) => [x, factOut(FACTS[x])])); };
const zpay = (o) => { const raw = Buffer.from(JSON.stringify(o), "utf8"); return { n: raw.length, z: zlib.deflateRawSync(raw, { level: 9 }).toString("base64") }; };
const RV_LESSONS = {}; for (const t of ["engineer", "pilot"]) for (const c of CAT[t]) { const L = LESSONS[c.id]; if (!L) continue; const { reviewed_by, updated, disclaimer, ...rest } = L; RV_LESSONS[c.id] = rest; }
const rvTerms = new Set(Object.values(RV_LESSONS).flatMap((L) => L.key_terms || [])), rvSrc = new Set(Object.values(RV_LESSONS).flatMap((L) => (L.sources || []).map((x) => x.id)));
const RV_PARTS = Object.fromEntries(PCAT.filter((c) => PARTS[c.id]).map((c) => [c.id, PARTS[c.id]]));
const CKM = loadCockpitModes();
const REVIEW = {
  lessons: zpay({ lessons: RV_LESSONS, facts: usedFacts(RV_LESSONS), glossary: Object.fromEntries([...rvTerms].filter((t) => GLOSS[t]).sort().map((t) => [t, { ar: GLOSS[t].ar, en: GLOSS[t].en, status: GLOSS[t].status }])),
    sources: Object.fromEntries([...rvSrc].filter((x) => SOURCES[x]).sort().map((x) => [x, SOURCES[x]])) }),
  parts: zpay({ parts: RV_PARTS, facts: usedFacts(RV_PARTS) }),
  ckmodes: CKM ? zpay(cockpitModesPayload(CKM)) : null };   // the lessons, cards and modes with their English (*_en): this private copy has it all
// the full open copy is read by students: without the reviewers' own notes (needs_review: file names, questions to the owner), as on the
// website; a value that is not verified still says «قيد التحقق» in its place
const noNotes = (o) => Object.fromEntries(Object.entries(o).map(([k, { needs_review, ...d }]) => [k, d]));
const OPEN = { lessons: zpay({ lessons: noNotes(RV_LESSONS), facts: usedFacts(RV_LESSONS), glossary: Object.fromEntries([...rvTerms].filter((t) => GLOSS[t]).sort().map((t) => [t, { ar: GLOSS[t].ar, en: GLOSS[t].en, status: GLOSS[t].status }])),
    sources: Object.fromEntries([...rvSrc].filter((x) => SOURCES[x]).sort().map((x) => [x, SOURCES[x]])) }), parts: zpay({ parts: noNotes(RV_PARTS), facts: usedFacts(RV_PARTS) }) };
// the same texts one file a module: the app of dist/claude takes a module's file when one of its lessons is opened (186l c7lFar)
const openPacks = () => { const by = {}; for (const [id, L] of Object.entries(noNotes(RV_LESSONS))) (by[L.module] ||= {})[id] = L;
  return Object.fromEntries(Object.entries(by).map(([m, X]) => { const v = Object.values(X), T = new Set(v.flatMap((L) => L.key_terms || [])), S = new Set(v.flatMap((L) => (L.sources || []).map((x) => x.id)));
    return [m, zpay({ lessons: X, facts: usedFacts(X), glossary: Object.fromEntries([...T].filter((t) => GLOSS[t]).sort().map((t) => [t, { ar: GLOSS[t].ar, en: GLOSS[t].en, status: GLOSS[t].status }])),
      sources: Object.fromEntries([...S].filter((x) => SOURCES[x]).sort().map((x) => [x, SOURCES[x]])) })]; })); };
const rvJs = (p) => (p ? `{n:${p.n},z:"${p.z}"}` : "null");
const RV_SCRIPT = `<script>/* the owner's private review copy only (tools/pages/review_book.mjs): the Cessna 172 lessons, detailed part cards and cockpit mode texts for the app */
window.BIRJIS_C172_REVIEW={lessons:${rvJs(REVIEW.lessons)},parts:${rvJs(REVIEW.parts)},ckmodes:${rvJs(REVIEW.ckmodes)}};
if(typeof C7_INLINE!=="undefined"){C7_INLINE.lessons=BIRJIS_C172_REVIEW.lessons;C7_INLINE.parts=BIRJIS_C172_REVIEW.parts;C7_INLINE.ckmodes=BIRJIS_C172_REVIEW.ckmodes;}
</script>
`;
if (/<\/script|<!--/i.test(RV_SCRIPT.slice(8, -10))) throw new Error("review book: the app payload would end its <script> early");
// a second page of an artifact gets no wrapper of its own; BIRJIS_C172 names these pages for the section-1 Home card (191-x_c172.js c7Where),
// and full:true tells the app (186c acC7Full) that this copy carries the Cessna's text itself. The payload goes right after the app's own
// script (it fills C7_INLINE, which that script declares; nothing reads it before the student opens a lesson, a card or the cockpit).
let atlasKB = 0;
if (fs.existsSync(atlas)) { const A = fs.readFileSync(atlas, "utf8"), end = A.lastIndexOf("</script>"); if (end < 0) throw new Error("review book: no </script> in dist/aircraft-atlas.html");
  const page = '<!doctype html>\n<meta charset="utf-8">\n<script>window.BIRJIS_C172={hub:"c172.html",lessons:"index.html",full:true};</script>\n' + A.slice(0, end + 9) + "\n" + RV_SCRIPT + A.slice(end + 9);
  fs.writeFileSync(path.join(OUT, "atlas.html"), page); atlasKB = Math.round(Buffer.byteLength(page) / 1024); }
else console.warn("review book: dist/aircraft-atlas.html missing (run ./build.sh); atlas.html not written");
// ---------- dist/app: the PUBLIC Claude copy (the owner's shared link): the app, the viewer, and the titles only
const APP = path.join(ROOT, "dist/app");
fs.rmSync(APP, { recursive: true, force: true }); fs.mkdirSync(APP, { recursive: true });
const tlist = { engineer: [], pilot: [], parts: [] };
for (const t of ["engineer", "pilot"]) { let mod = "";
  for (const c of CAT[t]) { if (c.module !== mod) { mod = c.module; tlist[t].push(`<li class="grp"><bdi>${esc(c.module)}</bdi> · ${esc(c.module_title_ar)}</li>`); }
    tlist[t].push(`<li data-id="${c.id}"><span class="row"><span class="id">${c.id}</span><span class="t">${esc(c.title_ar)} <small class="muted"><bdi>${esc(c.title_en)}</bdi></small></span><span class="chip lock">تنفتح بكود</span></span></li>`); } }
grp = "";
for (const c of PCAT) { if (c.group !== grp) { grp = c.group; tlist.parts.push(`<li class="grp"><bdi>${esc(c.group)}</bdi> · ${esc(c.group_title_ar)}</li>`); }
  tlist.parts.push(`<li data-id="${pid(c.id)}"><a href="c172.html#parts=${esc(c.id)}"><span class="id">${String(c.no).padStart(3, "0")}</span><span class="t">${esc(c.name_ar)} <small class="muted"><bdi>${esc(c.name_en)}</bdi></small></span><span class="chip"><bdi>ATA ${esc(c.ata)}</bdi></span><span class="chip">◎ على الطائرة</span></a></li>`); }
const APP_BRAND = '<a class="rv-brand" href="index.html">بيرجس</a>';
const appLessons = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>بيرجس: دروس سيسنا 172</title>
<meta name="robots" content="noindex">
<style>
${faces}
${css}
${RV_CSS}
.rv-list .row{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:10px;background:var(--panel);border:1px solid var(--line)}
.rv-list li.hit .row,.rv-list li.hit a{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent)}
</style>
</head>
<body>
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>
<header class="rv-top"><div class="rv-in">${APP_BRAND}<p class="rv-note">${NOTICE}.</p></div></header>
<main class="rv-in" id="main">
<h1>دروس سيسنا 172</h1>
<p class="lead">${n(CAT.engineer.length)} درس لمسار المهندس و${n(CAT.pilot.length)} لمسار الطيار، و${n(PCAT.length)} قطعة على المجسّم. هنا العناوين فقط: نص الدروس وبطاقات القطع الكاملة على موقع بيرجس وتنفتح بكود قسم سيسنا 172.</p>
<div class="toolbar"><a class="btn" href="c172.html">المجسّم ثلاثي الأبعاد (${n(PCAT.length)} قطعة)</a><a class="btn ghost" href="index.html">رجوع للتطبيق</a></div>
<div class="rv-tabs" role="tablist"><button role="tab" aria-selected="true" data-for="engineer">دروس المهندس (${CAT.engineer.length})</button><button role="tab" aria-selected="false" data-for="pilot">دروس الطيار (${CAT.pilot.length})</button><button role="tab" aria-selected="false" data-for="parts">القطع (${PCAT.length})</button></div>
<p><input id="q" class="search" type="search" placeholder="ابحث بالعنوان أو الرقم…" aria-label="ابحث في الدروس والقطع" dir="auto"></p>
${["engineer", "pilot", "parts"].map((k, i) => `<ul class="rv-list" data-list="${k}"${i ? " hidden" : ""}>${tlist[k].join("")}</ul>`).join("\n")}
<p class="disclaimer">${esc(DISCLAIMER)}</p>
</main>
<script>
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var tab="engineer";
  function pick(t){ tab=t; $$(".rv-tabs [data-for]").forEach(function(x){ x.setAttribute("aria-selected",x.dataset.for===t?"true":"false"); }); filter(); }
  $$(".rv-tabs [data-for]").forEach(function(b){ b.addEventListener("click",function(){ pick(b.dataset.for); }); });
  function filter(){ var q=$("#q").value.trim().toLowerCase();
    $$(".rv-list").forEach(function(ul){ ul.hidden=q?false:ul.dataset.list!==tab;
      $$("li",ul).forEach(function(li){ li.hidden=!!q&&(li.classList.contains("grp")||li.textContent.toLowerCase().indexOf(q)<0); }); }); }
  $("#q").addEventListener("input",filter);
  /* #E001, #P010 or #part-<id> (the viewer's links): open that list and mark the row */
  function go(){ var h=location.hash.slice(1); try{ h=decodeURIComponent(h); }catch(e){} $$("li.hit").forEach(function(li){ li.classList.remove("hit"); });
    var li=null; $$("li[data-id]").forEach(function(x){ if(x.dataset.id===h) li=x; }); if(!li) return;
    pick(li.closest("[data-list]").dataset.list); li.classList.add("hit"); li.scrollIntoView({block:"center"}); }
  addEventListener("hashchange",go); go();
})();
</script>
</body>
</html>
`;
const appC172 = c172Page({ brand: APP_BRAND, note: `${NOTICE}.`, cardLead: "",
  nav: '<a class="btn ghost" href="lessons.html">دروس سيسنا (العناوين)</a><a class="btn ghost" href="index.html">رجوع للتطبيق</a>',
  partHref: (p) => `c172.html#parts=${esc(p.id)}`,
  links: 'window.BIRJIS_VIEWER_LINKS={part:function(id){return "lessons.html#part-"+String(id).replace(/_/g,"-")},lesson:function(id){return "lessons.html#"+id},ask:null,cockpit:null};',
  foot: "المجسّم أصلي مرسوم بالكود لبيرجس (بلا شعارات). القطع الداخلية مرسومة تخطيطياً للتعليم. القمرة التفاعلية وبطاقات القطع الكاملة واسأل ميسلون على موقع بيرجس." });
fs.writeFileSync(path.join(APP, "c172.html"), appC172); fs.writeFileSync(path.join(APP, "lessons.html"), appLessons);
// the app is the artifact's own page, so it stays a fragment (the artifact wraps it, as for the link published since 2026-11)
if (fs.existsSync(atlas)) fs.writeFileSync(path.join(APP, "index.html"), '<script>window.BIRJIS_C172={hub:"c172.html",lessons:"lessons.html"};</script>\n' + fs.readFileSync(atlas, "utf8"));
console.log(`public copy: dist/app/index.html (the app), c172.html (${Math.round(Buffer.byteLength(appC172) / 1024)} KB), lessons.html (${Math.round(Buffer.byteLength(appLessons) / 1024)} KB, titles only)`);
console.log(`review book: ${counts.lessons} lessons (${counts.drafts} drafts), ${counts.parts} part cards → dist/review/index.html (${Math.round(Buffer.byteLength(html) / 1024)} KB), c172.html (${Math.round(Buffer.byteLength(c172) / 1024)} KB, viewer script ${Math.round(js.length / 1024)} KB)`);
console.log(`review app: dist/review/atlas.html (${atlasKB} KB) carries ${Object.keys(RV_LESSONS).length} lessons, ${Object.keys(RV_PARTS).length} part cards and ${CKM ? CKM.checklist.length : 0} checklist steps for the app (${Math.round(Object.values(REVIEW).reduce((a, p) => a + (p ? p.z.length : 0), 0) / 1024)} KB compressed)`);

// ---------- dist/claude: the full copy for the owner, four pages (see the top of this file)
const CL = path.join(ROOT, "dist/claude");
fs.rmSync(CL, { recursive: true, force: true }); fs.mkdirSync(CL, { recursive: true });
const swap = (text, pairs, what) => { for (const [a, b, min = 1] of pairs) { const k = text.split(a).length - 1; if (k < min) throw new Error(`claude copy: ${what} has ${k} of ${a}`); text = text.split(a).join(b); } return text; };
const GAME = "القمرة الحيّة ولعبة الطيران", GAME_EN = "Live cockpit and flight game";
// flight.html: the flight page's bundle, as the site builds it (tools/pages/build.mjs), in one inline script
const flightFacts = { name: "birjis-facts", setup(b) { b.onResolve({ filter: /^birjis:facts$/ }, (a) => ({ path: a.path, namespace: "birjis" }));
  b.onLoad({ filter: /.*/, namespace: "birjis" }, () => ({ loader: "json", contents: JSON.stringify(Object.fromEntries(Object.entries(FACTS).map(([k, f]) => [k, (({ source_id, ...x }) => x)(factOut(f))]))) })); } };
const flightBuilt = await esbuild.build({ entryPoints: [path.join(ROOT, "site/v2/flight/main.js")], bundle: true, write: false, format: "iife", minify: true, charset: "utf8", target: ["es2020", "chrome80", "safari14"],
  alias: { three: path.join(ROOT, "node_modules/three-v2/build/three.module.js") }, plugins: [flightFacts, flightData(ROOT)], legalComments: "eof", logLevel: "warning" });
// the site's addresses become this copy's pages: the flat cockpit is the app's Cockpit tab (index.html#c172-cockpit, opened by APP_JS)
const flightJs = swap(flightBuilt.outputFiles[0].text, [['href="/c172/cockpit/"', 'href="index.html#c172-cockpit"', 2], ['href="/c172/"', 'href="c172.html"'], ['href="/account/?next=%2Fc172%2Fflight%2F#code"', 'href="index.html"', 2]], "the flight bundle").replace(/<\/script/gi, "<\\/script");
if (/<!--/.test(flightJs) || /\bimport\s*\(/.test(flightJs)) throw new Error("claude copy: the flight bundle has <!-- or a dynamic import left; it must be one self-contained script");
const CKPAY = CKM ? cockpitModesPayload(CKM) : null;
if (!CKPAY || !CKPAY.flight_game || !CKPAY.mfd_checklists || !CKPAY.flight_walk || !CKPAY.flight_radio) throw new Error("claude copy: the flight game's texts are missing");
const inJs = (o) => JSON.stringify(o).replace(/</g, "\\u003c").replace(/\u2028|\u2029/g, (c) => (c === "\u2028" ? "\\u2028" : "\\u2029"));
// the page's two questions to the server, answered here: this copy is open (section 1), and its texts are in the page. Every other
// /api/ call gets 503, so progress and the logbook stay in this browser
const apiJs = `(function(){var me={user:{email:"birjis",ent:{1:{live:true,expires_at:"2099-01-01T00:00:00Z"}}},config:{}},ck=${inJs({ modes: CKPAY, facts: usedFacts(CKPAY) })},net=window.fetch;
window.fetch=function(u){var p=typeof u==="string"?u:u&&u.url||"";if(p.indexOf("/api/")!==0)return net.apply(window,arguments);
var a=p==="/api/auth/me"?me:p==="/api/cockpit/1"?ck:null;return Promise.resolve(new Response(JSON.stringify(a||{error:"offline"}),{status:a?200:503,headers:{"content-type":"application/json"}}));};})();`;
const facesAll = [400, 500, 600, 700].flatMap((w) => [["arabic", AR], ["latin", LA]].map(([x, u]) => `@font-face{font-family:'IBM Plex Sans Arabic';font-weight:${w};font-display:swap;src:url(${font(`ibm-plex-sans-arabic-${x}-${w}-normal.woff2`)}) format('woff2');unicode-range:${u}}`))
  .concat(`@font-face{font-family:'IBM Plex Mono';font-weight:400;font-display:swap;src:url(${font("ibm-plex-mono-latin-400-normal.woff2")}) format('woff2')}`).join("\n");
const HEAD = (title, search) => `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title>
${search ? `<meta name="claude:search" content="${esc(search)}">\n` : ""}<meta name="robots" content="noindex">`;
const BACK = '<a class="btn bjBack" href="index.html"><span class="dir-icon" aria-hidden="true">←</span> رجوع لبيرجس</a>';
const flightHtml = `${HEAD("بيرجس: " + GAME)}
<style>
${facesAll}
${css}
${fs.readFileSync(path.join(ROOT, "site/v2/flight/flight.css"), "utf8")}
${RV_CSS}
.rv-fl{width:100%;box-sizing:border-box}
</style>
</head>
<body>
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>
<header class="rv-top"><div class="rv-in">${BACK}<a class="rv-brand" href="index.html">بيرجس</a><p class="rv-note">${NOTICE}.</p></div></header>
<main class="rv-in rv-fl" id="main">
<h1>${GAME}</h1><p class="muted" id="flNotice">قيم تدريبية للعبة والتعليم، ليست بيانات تشغيل ولا بديلاً عن دليل الطائرة المعتمد</p>
<div id="flight" class="flight-app"></div>
<div class="toolbar"><a class="btn ghost" href="index.html">التطبيق</a><a class="btn ghost" href="lessons.html">دروس سيسنا 172</a></div>
<p class="disclaimer">${esc(DISCLAIMER)}</p>
</main>
<script>${siteData}${apiJs}</script>
<script>${flightJs}</script>
</body>
</html>
`;
fs.writeFileSync(path.join(CL, "flight.html"), flightHtml);
// c172.html and lessons.html: the review copy's two pages, their links inside this copy, and a way to the game
fs.writeFileSync(path.join(CL, "c172.html"), swap(c172, [["index.html#", "lessons.html#", 101], ['"index.html"', '"lessons.html"', 2], ['href="atlas.html">التطبيق القديم</a>', `href="index.html">التطبيق</a><a class="btn" href="flight.html">${GAME}</a>`],
  ["بيرجس <small>نسخة المراجعة</small>", "بيرجس"], ['<div class="rv-in"><a class="rv-brand"', `<div class="rv-in">${BACK}<a class="rv-brand"`], ["القمرة التفاعلية واسأل ميسلون تشتغل بالموقع نفسه (معاينة Netlify).", ""]], "c172.html"));
// (without the review copy's final report: it is an older report of the project, and says some parts are not in the copy it is about)
const REP_ART = REPORT ? arts[0] : "", REP_CARD = REPORT ? (html.match(/<div class="rv-app"><p>التقرير النهائي:[\s\S]*?<\/div>\n/) || [""])[0] : "";
if (REPORT && (!REP_CARD || html.split(REP_ART).length !== 2)) throw new Error("claude copy: the report is not where it was in the review page");
const lessonsBody = html.slice(html.indexOf("<style>")).split(REP_ART || "\0").join("").split(REP_CARD || "\0").join("").replace(/<section class="review">[\s\S]*?<\/section>/g, ""), lessonsHead = html.slice(0, html.indexOf("<style>"));
if (!/^<title>/.test(lessonsHead)) throw new Error("claude copy: the review page starts differently");
const FULL_LESSONS = `${HEAD("بيرجس: دروس سيسنا 172")}\n` + swap(lessonsBody, [["atlas.html", "index.html"], ['<div class="rv-in"><a class="rv-brand"', `<div class="rv-in">${BACK}<a class="rv-brand"`], ["بيرجس <small>نسخة المراجعة</small>", "بيرجس"], ["افتح التطبيق القديم", "افتح التطبيق"], ["التطبيق القديم (", "التطبيق ("], ["كصفحة ثانية بهذه النسخة", "بهذه النسخة"], [". هذه نسخة خاصة للمالك تعرض كل المحتوى (حتى المدفوع والمسودات).", "."], ['</style>\n<div dir="rtl" lang="ar">', '</style>\n</head>\n<body>\n<div dir="rtl" lang="ar">'],
  ['<div class="rv-stats">', `<div class="rv-app"><p>${GAME}: كل زر بالقمرة يشتغل، ومهمات بدرجات، وطيران حر.</p><a class="btn" href="flight.html">افتحها</a></div>\n<div class="rv-stats">`]], "lessons.html") + "</body>\n</html>\n";
// The words of the lessons and of the part cards stand beside the page, one file a module or a group, named by its contents, and come when
// a lesson or a card is opened: all of them in one page made it slow to open and grew with every new lesson (a file over 9 MB is not reviewed).
function splitLessons(page) { const files = {}, home = {}, put = {}, name = {};
  for (const t of ["engineer", "pilot"]) for (const c of CAT[t]) home[c.id] = `les-${c.module.toLowerCase()}`; for (const c of PCAT) home[pid(c.id)] = `card-${c.group.toLowerCase()}`;
  const RE = /<article class="lesson" data-v="([\w-]+)" hidden>\n([\s\S]*?)\n<\/article>/g; let left = 0;
  for (const [, id, html] of page.matchAll(RE)) { if (!home[id]) { left++; continue; } (put[home[id]] ||= {})[id] = html; }
  const mo = Object.fromEntries(Object.entries(scenesByModule(RV_LESSONS)).map(([m, ids]) => [`les-${m.toLowerCase()}`, ids.map((i) => MO_SC[i] || die(`claude copy: a lesson of ${m} shows the unknown scene ${i}`)).join("\n") + "\n"]));
  for (const [k, v] of Object.entries(put)) { const js = (mo[k] || "") + `(function(a){${Object.entries(v).map(([i, h]) => `a[${JSON.stringify(i)}]=${JSON.stringify(h)};`).join("\n")}})(window.BJ_ART=window.BJ_ART||{});\n`; name[k] = `${k}.${crypto.createHash("sha256").update(js).digest("hex").slice(0, 10)}.js`; files[name[k]] = js; }
  const n1 = Object.keys(home).length, n2 = Object.values(put).reduce((a, v) => a + Object.keys(v).length, 0); if (left || n1 !== n2) throw new Error(`claude copy: ${n2} of ${n1} lessons and cards found in the lessons page, ${left} unknown`);
  if (page.split(MO_ALL).length !== 2) throw new Error("claude copy: the scenes are not in the lessons page once");
  const light = page.replace(MO_ALL + "\n", () => "").replace(RE, (_, id, html) => { const top = html.match(/^<p class="crumbs">[\s\S]*?<\/h1>(?:<p class="en">[\s\S]*?<\/p>)?/); if (!top) throw new Error(`claude copy: ${id} has no heading`);
    return `<article class="lesson" data-v="${id}" data-from="${name[home[id]]}" hidden>\n${top[0]}\n<p class="muted rv-wait" role="status">يفتح…</p>\n</article>`; });
  return { page: light, files }; }
{ const { page, files } = splitLessons(FULL_LESSONS); fs.writeFileSync(path.join(CL, "lessons.html"), page); for (const [f, js] of Object.entries(files)) fs.writeFileSync(path.join(CL, f), js); }
// index.html: the app with the Cessna's text (atlas.html), and for this copy only a card to the game on Home and over the Cessna's Cockpit
// and Flight tabs (the app itself is not touched: these are its own global functions, wrapped after its script). The copy is
// open (the owner's choice) and has no accounts: ACCT.off, as for a deployment without the account function, so nothing is locked and the
// sign-in screen that the app starts with never shows.
const PICS = Object.fromEntries(["cockpit", "flight"].map((k) => [k, "data:image/jpeg;base64," + fs.readFileSync(path.join(ROOT, `tools/pages/game-${k}.jpg`)).toString("base64")]));
const GM_CSS = `<style>#acGate{display:none!important}
.gmCard{margin-block:4px 18px;padding:14px;border:2px solid var(--gold,#FFB03A);border-radius:18px;background:var(--panel2)}
.gmCard h2{margin:0 0 12px;font-size:20px;line-height:1.5}.gmNew{display:inline-block;background:#FFB03A;color:#1A1204;border-radius:999px;padding:1px 12px;font-size:14px;margin-inline-end:4px}
.gmBoxes{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr))}
.gmBox{display:grid;border-radius:14px;overflow:hidden;background:#18181B;color:#fff;text-decoration:none;border:1px solid var(--line)}
.gmBox img{display:block;width:100%;height:auto;aspect-ratio:16/8;object-fit:cover}.gmT{display:grid;gap:2px;padding:10px 14px 0}.gmT b{font-size:18px}.gmT small{color:#C9C9CF;font-size:14px;line-height:1.6}
.gmGo{margin:10px 14px 14px;min-height:52px;display:grid;place-items:center;background:#FFB03A;color:#1A1204;border-radius:12px;font-weight:700;font-size:18px}
.gmBox:focus-visible{outline:3px solid #6CE0F0;outline-offset:2px}.gmBox:hover .gmGo{filter:brightness(1.08)}
#uiNav .tgs{grid-template-columns:repeat(6,minmax(0,1fr))}#uiNav #gmNav{position:relative;text-decoration:none;color:#FFB03A;font-weight:700}
.gmDot{position:absolute;inset-block-start:4px;inset-inline-end:26%;width:8px;height:8px;border-radius:50%;background:#FF5A3C}
@media (min-width:1000px){#uiNav .tgs{grid-template-columns:1fr}}</style>`;
const GRADED = JSON.parse(fs.readFileSync(path.join(ROOT, "data/missions.json"), "utf8")).missions.filter((m) => m.graded !== false).length;
const APP_JS = `<script>/* the full Claude copy only (tools/pages/review_book.mjs): the way to flight.html */
try{ (function(){ if(typeof renderTab!=="function"||typeof ilTA!=="function") return;
  var PIC=${JSON.stringify(PICS)};
  try{ ACCT.off=true; acRefresh(); acGateSync(); }catch(e){ console.error(e); }
  function box(href,pic,ar,en,sub,subEn){ var L=ilTA; return '<a class="gmBox" href="'+href+'"><img alt="" src="'+PIC[pic]+'"><span class="gmT"><b>'+L(ar,en)+'</b><small>'+L(sub,subEn)+'</small></span><span class="gmGo">'+L("اضغط هنا","Tap here")+'</span></a>'; }
  function card(){ var L=ilTA; return '<section class="gmCard" data-game aria-label="'+L("الجديد في بيرجس","New in Birjis")+'"><h2><span class="gmNew">'+L("جديد","New")+'</span> '+L("سيسنا 172: القمرة والطيران","Cessna 172: cockpit and flight")+'</h2><div class="gmBoxes">'
    +box("flight.html#cockpit","cockpit","ادخل القمرة الحيّة","Enter the live cockpit","كل زر ومفتاح ومقبض يشتغل","Every switch, key and knob works")
    +box("flight.html","flight","العب لعبة الطيران","Play the flight game","${GRADED} مهمة بدرجات، وطيران حر، ودفتر طيار","${GRADED} graded missions, free flight and a pilot logbook")+'</div></section>'; }
  /* over Home, and over the Cockpit and Flight tabs whatever aircraft is on screen */
  function put(){ try{ if((S.tab==="home"||S.tab==="ckpt"||S.tab==="fly")&&!$tp.querySelector("[data-game]")) $tp.insertAdjacentHTML("afterbegin",card());
    var n=document.querySelector("#gmNav .uiNl"); if(n) n.textContent=ilTA("القمرة","Cockpit"); }catch(e){ console.error(e); } }
  try{ document.querySelector("#uiNav .tgs").insertAdjacentHTML("beforeend",'<a class="tg" id="gmNav" href="flight.html"><span class="uiNi"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h5M15.5 12h5M12 15.5v5"/><circle cx="12" cy="12" r="3.5"/></svg></span><span class="uiNl">القمرة</span><i class="gmDot" aria-hidden="true"></i></a>'); }catch(e){ console.error(e); }
  /* this copy opens on the Cessna (the owner's choice, 2026-12-22): the switch in the header follows */
  [].forEach.call(document.querySelectorAll(".top .seg button[data-ac]"),function(b){ b.setAttribute("aria-pressed",b.dataset.ac===S.ac); });
  var orig=renderTab; renderTab=function(){ orig.apply(this,arguments); put(); }; put();
  document.addEventListener("il-lang",function(){ var g=$tp.querySelector("[data-game]"); if(g) g.remove(); put(); });   /* the card and the button in the new language */
  function go(){ if(location.hash==="#c172-cockpit"&&typeof c7Cockpit==="function") c7Cockpit(); }
  addEventListener("hashchange",go); addEventListener("load",function(){ setTimeout(go,450); });
})(); }finally{ document.documentElement.classList.remove("boot"); }   /* Home and its card are shown together (190-p4s~start.js: hold) */
</script>
`;
// Nothing of this page comes from another address (2026-12-22: three.js and the fonts were asked from outside at the first moment, and where
// they did not arrive the page opened on «العرض ثلاثي الأبعاد غير متاح الآن»): both are inside it. The same two buttons as the site's error page
// (tools/rescue/) show when the page arrives cut or its script stops, and the sign-in card is off from the first line, so it never flashes.
const THREE_JS = fs.readFileSync(path.join(ROOT, "node_modules/three/build/three.min.js"), "utf8"); if (/<\/script|<!--/i.test(THREE_JS)) throw new Error("claude copy: three.min.js cannot go inline");
const RES = (f) => fs.readFileSync(path.join(ROOT, "tools/rescue", f), "utf8").trim();
const RESCUE = `<style>${RES("rescue.css")}</style>
<script>window.birjisLogo="data:image/png;base64,${fs.readFileSync(path.join(ROOT, "tools/site_static/logo.png")).toString("base64")}";
${RES("rescue.js")}
document.addEventListener("DOMContentLoaded",function(){ if(!window.birjisUp||window.birjisMiss) birjisRescue.show("boot"); });</script>`;
// The heavy scripts stand beside the page as files of their own (2026-12-24: with everything inside it index.html had grown to 9.8 MB, and the
// host answered that it could not review it, so people outside could not open that version; at 9.6 MB it could). Same scripts, same order: a
// plain <script src> waits like an inline one. The name holds a mark of the contents, so a new page never runs with an old copy of a file.
// A file that does not arrive shows the card with «إعادة التحميل». The two long texts of the app's script (the English layer, the motions)
// are declarations of their own and go before it. dist/one keeps the page in one piece (FULL_INDEX).
let FULL_INDEX = "";
const splitPage = (html) => {
  const files = {}, out = (name, js) => { js = js.trim() + "\n"; try { new vm.Script(js); } catch (e) { throw new Error(`claude copy: ${name}.js does not parse: ${e.message}`); }
    const f = `${name}.${crypto.createHash("sha256").update(js).digest("hex").slice(0, 10)}.js`; files[f] = js; return `<script src="${f}" onerror="birjisMiss=1"></script>`; };
  const S = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].filter((m) => m[1].length > 5e5); if (S.length !== 3) throw new Error(`claude copy: ${S.length} heavy scripts in index.html, expected three.js, the app and the lessons`);
  const [three, app, texts] = S.map((m) => m[1]); if (!/Three\.js Authors/.test(three.slice(0, 300)) || !app.includes(";window.birjisUp=1;") || !texts.includes("window.BIRJIS_C172_REVIEW=")) throw new Error("claude copy: the heavy scripts of index.html are not in their order");
  const long = [/^const ILDATA=\{.*$/m, /^var C7MO_SRC=.*$/m].map((q) => { const m = app.match(new RegExp(q.source, "gm")); if (!m || m.length !== 1) throw new Error(`claude copy: ${q} is there ${m ? m.length : 0} times`); return m[0]; });
  // the scenes of the lessons' motions go beside the words of their module (BJ_MO, 186r); the player stays with the page's data
  const sc = app.match(/^var C7MO_SC=(\{\n[\s\S]*?\n\});$/m); if (!sc) throw new Error("claude copy: the app has no motion scenes (C7MO_SC)"); const SC = JSON.parse(sc[1]), byMod = scenesByModule(RV_LESSONS);
  const full = rvJs(OPEN.lessons), at1 = {}; if (texts.split(full).length !== 2) throw new Error("claude copy: the lessons' texts are not in the page once");
  for (const [m, p] of Object.entries(openPacks())) { const js = `(window.BJ_TXT=window.BJ_TXT||{}).${m}=${rvJs(p)};\nObject.assign(window.BJ_MO=window.BJ_MO||{},${JSON.stringify(Object.fromEntries((byMod[m] || []).map((i) => [i, SC[i] || die(`claude copy: a lesson of ${m} shows the unknown scene ${i}`)])))});\n`, f = `txt-${m.toLowerCase()}.${crypto.createHash("sha256").update(js).digest("hex").slice(0, 10)}.js`; files[f] = js; at1[m] = f; }
  const tags = [out("three", three), out("data", long.join("\n")) + "\n" + out("app", long.reduce((t, l) => t.replace(l, () => ""), app).replace(sc[0], () => "var C7MO_SC={};")), out("lessons", texts.replace(full, () => `{at:${JSON.stringify(at1)}}`))];
  let page = "", at = 0; S.forEach((m, i) => { page += html.slice(at, m.index) + tags[i]; at = m.index + m[0].length; }); page += html.slice(at);
  return { page, files };
};
if (fs.existsSync(atlas)) { const page = fs.readFileSync(path.join(OUT, "atlas.html"), "utf8"), t = page.match(/<title>([^<]*)<\/title>\n/), at = page.lastIndexOf("</script>") + 9;
  if (!t) throw new Error("claude copy: atlas.html has no title");
  const main = page.lastIndexOf("</script>", page.indexOf("window.BIRJIS_C172_REVIEW")); if (main < 1e6) throw new Error("claude copy: the app's script is not where it was");   // the app's script ends before the owner's texts
  const app = page.slice(0, main).trimEnd() + "\n;window.birjisUp=1;\n" + page.slice(main, at) + "\n" + APP_JS + page.slice(at);
  const gf = app.match(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>\n/), pre = app.match(/<link rel="preconnect"[^>]*>\n/g) || []; if (!gf || pre.length !== 2) throw new Error("claude copy: the app's font links are not where they were");
  FULL_INDEX = `${HEAD(t[1], "بيرجس: سيسنا 172 التفاعلية لطلبة الطيران: مجسّم ثلاثي الأبعاد، ودروس، وقمرة قيادة تفاعلية، ولعبة طيران بمهمات ودرجات. An interactive Cessna 172 for aviation students, in Arabic: a 3D model, lessons, a live cockpit and a flight simulator game.")}
<script>window.BIRJIS_C172={hub:"c172.html",lessons:"lessons.html",flight:"flight.html",full:true,hold:true};</script>
${RESCUE}
${GM_CSS}
` + swap(app, [['<!doctype html>\n<meta charset="utf-8">\n<script>window.BIRJIS_C172={hub:"c172.html",lessons:"index.html",full:true};</script>\n', ""], [t[0], ""], ['<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n', ""],
    ['<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>', `<script>${THREE_JS}</script>`], [pre[0], ""], [pre[1], ""], [gf[0], `<style id="bjF">${facesAll}</style>\n`],
    ["const ACCT={on:false, user:null, cfg:{}, ready:null, loaded:false};", "const ACCT={on:false, user:null, cfg:{}, ready:null, loaded:false, off:true};"],
    [rvJs(REVIEW.lessons), rvJs(OPEN.lessons)], [rvJs(REVIEW.parts), rvJs(OPEN.parts)]], "index.html");
  const { page: light, files } = splitPage(FULL_INDEX); fs.writeFileSync(path.join(CL, "index.html"), light); for (const [f, js] of Object.entries(files)) fs.writeFileSync(path.join(CL, f), js); }
console.log(`claude copy (full, open): dist/claude/ ${fs.readdirSync(CL).map((f) => `${f} ${Math.round(fs.statSync(path.join(CL, f)).size / 1024)} KB`).join(", ")}`);

// ---------- dist/one/birjis.html: the same four pages in ONE file that needs nothing else, not even the network (2026-12-22, the owner:
// the additions could not be found, and a link between separate files goes nowhere when one file is opened alone). The app is the page;
// the other three are packed in it and open over it in a frame. Their links and addresses go through BJL/BJH, a small address and
// history of their own (a frame without a URL cannot push states), so the game's back buttons work as on the site.
const ONE = path.join(ROOT, "dist/one"); fs.rmSync(ONE, { recursive: true, force: true }); fs.mkdirSync(ONE, { recursive: true });
const FRAME_JS = `(function(){var st=[{h:window.BJ_H0||"",s:null}],i=0,up=function(m){parent.postMessage(m,"*")};
function hashOf(u){u=u==null?"":String(u);var k=u.indexOf("#");return k<0||k===u.length-1?"":u.slice(k)}
function push(s,h){st=st.slice(0,i+1);st.push({h:h,s:s});i++}
function fire(){setTimeout(function(){dispatchEvent(new PopStateEvent("popstate",{state:st[i].s}));dispatchEvent(new Event("hashchange"))},0)}
window.BJL={get hash(){return st[i].h},set hash(v){v=String(v);v=hashOf(v[0]==="#"?v:"#"+v);if(v===st[i].h)return;push(null,v);fire()},pathname:"/",search:"",origin:"",href:"",reload:function(){up({bj:"go",to:window.BJ_PAGE+".html"+st[i].h})}};
window.BJH={get state(){return st[i].s},pushState:function(s,t,u){push(s,u==null?st[i].h:hashOf(u))},replaceState:function(s,t,u){st[i]={h:u==null?st[i].h:hashOf(u),s:s}},back:function(){if(i>0){i--;fire()}else up({bj:"close"})}};
addEventListener("message",function(e){if(e.source===parent&&e.data&&e.data.bj==="back"){if(i>0){BJH.back();up({bj:"stay"})}else up({bj:"close"})}});
addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey)return;var h=a.getAttribute("href");
if(h[0]==="#"){e.preventDefault();var t=h.length>1&&document.getElementById(h.slice(1));if(t){t.scrollIntoView();if(t.tabIndex<0)t.tabIndex=-1;t.focus({preventScroll:true})}else BJL.hash=h}
else if(/^(index|c172|lessons|flight)\\.html/.test(h)){e.preventDefault();up({bj:"go",to:h})}});})();`;
const packPage = (name) => {
  let t = name === "lessons" ? FULL_LESSONS : fs.readFileSync(path.join(CL, `${name}.html`), "utf8"), faces1 = name === "flight" ? facesAll : faces;
  if (t.split(faces1).length !== 2) throw new Error(`one file: ${name}.html does not carry the fonts once`);
  t = t.replace(faces1, () => "/*BJ-FACES*/").replace(/<script>([\s\S]*?)<\/script>/g, (_, js1) => "<script>" + js1
    .replace(/(?<![\w$.])(?:window\.)?location\.(hash|search|pathname|reload|href|origin)\b/g, "BJL.$1").replace(/(?<![\w$.])(?:window\.)?history\.(pushState|replaceState|back|state)\b/g, "BJH.$1") + "</script>");
  const at = t.indexOf("<head>") + 6; if (at < 6) throw new Error(`one file: ${name}.html has no head`);
  t = t.slice(0, at) + `<script>/*BJ-START*/${FRAME_JS}</script>` + t.slice(at);
  const raw = Buffer.from(t, "utf8"); return `<script type="text/plain" id="bjp-${name}" data-n="${raw.length}">${zlib.deflateRawSync(raw, { level: 9 }).toString("base64")}</script>`;
};
const OVER_JS = `<script>/* the one-file copy only (tools/pages/review_book.mjs): the packed pages, over the app */
(function(){ var ov=null, fr=null, last=null, pushed=false;
  function unpack(name){ var s=document.getElementById("bjp-"+name); return dlrUnz(s.textContent.trim(),+s.dataset.n).replace("/*BJ-FACES*/",function(){ return document.getElementById("bjF").textContent; }); }
  function pause(v){ try{ if(typeof GL!=="undefined"&&GL&&GL.setPaused) GL.setPaused(v); }catch(e){} }
  function open(name,hash){
    if(!ov){ last=document.activeElement; ov=document.createElement("div"); ov.id="bjOver"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true"); ov.setAttribute("aria-label",ilTA("القمرة والطيران","Cockpit and flight")); document.body.appendChild(ov);
      [].forEach.call(document.body.children,function(c){ if(c!==ov&&!c.inert&&!/^(SCRIPT|STYLE|LINK)$/.test(c.tagName)){ c.inert=true; c.setAttribute("data-bji",""); } });
      document.documentElement.classList.add("bjOn"); pause(true);
      if(!pushed) try{ history.pushState({bj:1},""); pushed=true; }catch(e){} }
    ov.innerHTML='<p role="status">'+ilTA("جارٍ الفتح…","Opening…")+'</p>'; fr=null;
    requestAnimationFrame(function(){ setTimeout(function(){ if(!ov) return; try{
      var html=unpack(name).replace("/*BJ-START*/",function(){ return "window.BJ_PAGE="+JSON.stringify(name)+";window.BJ_H0="+JSON.stringify(hash||"").replace(/</g,"\\\\u003c")+";"; });
      fr=document.createElement("iframe"); fr.title=ilTA("القمرة والطيران","Cockpit and flight"); fr.allow="fullscreen; autoplay; gamepad; screen-wake-lock"; fr.srcdoc=html;
      fr.addEventListener("load",function(){ var p=ov&&ov.querySelector("p"); if(p) p.remove(); try{ fr.focus(); }catch(e){} }); ov.appendChild(fr);
    }catch(e){ console.error(e); ov.innerHTML='<p role="alert">'+ilTA("تعذّر الفتح.","It could not be opened.")+' <button type="button" class="btn">'+ilTA("رجوع","Back")+'</button></p>'; ov.querySelector("button").onclick=function(){ close(); }; } },30); });
  }
  function close(fromBack){ if(!ov) return; ov.remove(); ov=fr=null; [].forEach.call(document.querySelectorAll("[data-bji]"),function(c){ c.inert=false; c.removeAttribute("data-bji"); });
    document.documentElement.classList.remove("bjOn"); pause(false); if(pushed&&!fromBack){ pushed=false; try{ history.back(); }catch(e){} } pushed=false; try{ last&&last.focus({preventScroll:true}); }catch(e){} }
  function to(h){ var m=/^(index|c172|lessons|flight)\\.html(#.*)?$/.exec(h); if(!m) return false;
    if(m[1]!=="index") open(m[1],m[2]); else { close(); if(m[2]==="#c172-cockpit"&&typeof c7Cockpit==="function") c7Cockpit(); } return true; }
  addEventListener("click",function(e){ var a=e.target.closest&&e.target.closest("a[href]"); if(a&&!e.ctrlKey&&!e.metaKey&&!e.button&&to(a.getAttribute("href"))) e.preventDefault(); },true);
  addEventListener("message",function(e){ if(!fr||e.source!==fr.contentWindow||!e.data) return; var d=e.data;
    if(d.bj==="go") to(String(d.to)); else if(d.bj==="close") close(); else if(d.bj==="stay"&&!pushed) try{ history.pushState({bj:1},""); pushed=true; }catch(x){} });
  /* the phone's back button: one step back inside the game, or out of it from its first screen */
  addEventListener("popstate",function(){ if(!ov) return; pushed=false; if(fr&&fr.contentWindow) fr.contentWindow.postMessage({bj:"back"},"*"); else close(true); });
})();
</script>
`;
if (fs.existsSync(atlas)) {
  const app = FULL_INDEX;
  const at = app.indexOf(APP_JS); if (at < 0) throw new Error("one file: the app has no card script");
  let one = app.slice(0, at) + APP_JS + ["flight", "c172", "lessons"].map(packPage).join("\n") + "\n" + OVER_JS + app.slice(at + APP_JS.length);
  const F1 = `<style id="bjF">${facesAll}</style>\n`;   // three.js and the fonts are inside index.html already; the packed pages take the fonts from here
  one = swap(one, [[F1, F1 + "<style>#bjOver{position:fixed;inset:0;z-index:100000;background:#09090B;color:#fff;display:grid;place-items:center}#bjOver iframe{position:absolute;inset:0;width:100%;height:100%;border:0}html.bjOn{overflow:hidden}</style>\n"]], "birjis.html");
  fs.writeFileSync(path.join(ONE, "birjis.html"), one);
  console.log(`one file: dist/one/birjis.html ${Math.round(Buffer.byteLength(one) / 1024)} KB`);
}
