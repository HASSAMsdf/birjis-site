#!/usr/bin/env node
// Builds the v2 pages into dist/site (after build.sh + mksite.py made the app at /):
//   /c172/ (section hub + 3D viewer), /c172/lessons/ (+ one page per visible lesson), /c172/parts/ (+ one page per part),
//   /c172/cockpit/, /c172/flight/, /account/, /admin/, /credits/, /about/, /contact/, /privacy/, /terms/, /404.html, and the pages of
//   sections 2 and 3 (/b737/, /a380-b747/) only while content/sections.json does not say "visible": false (it does since 2026-12-23),
//   sitemap.xml (merged), manifest.webmanifest + flight.webmanifest + icons, and the assets in /v2/<hash>/ (cached for a year: a change makes a new folder).
// Public pages carry only catalog data (titles, summaries, part names). A free lesson would be prerendered in full (none is free:
// config/access.json); every other body is fetched from /api/lesson/... after the server checks the entitlement (tools/pages/paid.mjs keeps them out of here).
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { esc, lessonBody, inline, DISCLAIMER, approxChip } from "../../site/v2/render.mjs";
import { publishDrafts, loadFacts, factOut, loadGlossary, loadLessons, loadParts, freeLessonIds, visible } from "./paid.mjs";
import { viewerValues } from "../legacy/c172_gen.mjs";   // the /c172/ viewer gets only its own rows of data/c172s-training-values.json
import { flightHead, flatHead, unlessGone } from "./cockpit_head.mjs";   // the two cockpit pages open inside the app
import { flightData } from "./flight_data.mjs";   // the live cockpit gets data/*.json without the source notes no page code reads (ق207)
// PAGES_OUT (tests only: security_test builds the pages with drafts into a temporary folder) replaces dist/site; it must hold an index.html and
// a _headers file, and the assets are bundled in a folder next to it instead of build/v2
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), OUT = process.env.PAGES_OUT ? path.resolve(process.env.PAGES_OUT) : path.join(ROOT, "dist/site");
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const CFG = rd("site.config.json"), URL0 = CFG.site_url.replace(/\/?$/, "/"), DRAFTS = publishDrafts();
const NOTICE = "للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة";
const SHOWN = (id) => rd("content/sections.json").find((s) => s.id === id)?.visible !== false, JETS = SHOWN(2) || SHOWN(3);   // the airliners' pages, names and links
const NOT_AFFILIATED = `بيرجس موقع تعليمي مستقل، غير تابع لـ${JETS ? "Boeing أو Airbus أو " : ""}Textron Aviation أو Garmin أو Lycoming ولا معتمد منها؛ الأسماء تُستخدم للتعريف ${JETS ? "بالطائرات" : "بالطائرة"} فقط. Garmin وG1000 علامتان تجاريتان لـGarmin Ltd. أو شركاتها التابعة.`;
if (!fs.existsSync(path.join(OUT, "index.html"))) { console.error("dist/site/index.html missing: run ./build.sh && python3 tools/mksite.py first"); process.exit(1); }

// ---------- data
const byUnit = (L) => L.sort((a, b) => a.module.slice(1) - b.module.slice(1)), CAT = { engineer: byUnit(rd("content/catalog/engineer.json")), pilot: byUnit(rd("content/catalog/pilot.json")) }, PCAT = rd("content/catalog/parts.json").parts;
const SECTIONS = rd("content/sections.json").filter((s) => s.visible !== false), SOURCES = rd("content/sources.json");   // only what the site shows
const FACTS = Object.fromEntries(loadFacts().map((f) => [f.key, f])), GLOSS = Object.fromEntries(loadGlossary().map((g) => [g.id, g]));
const FREE = freeLessonIds(), LESSONS = Object.fromEntries(loadLessons().map((l) => [l.id, l])), PARTS = Object.fromEntries(loadParts().map((p) => [p.id, p]));
const lessonVisible = (id) => LESSONS[id] && visible(LESSONS[id], DRAFTS);
// every count a page says is counted from what this build shows: the lessons a student can open, the parts listed. A build that shows no
// lesson (production while they are drafts) says «دروس», with no number
const arN = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n % 100 < 3 ? `${n} ${one.split(" ")[0]}` : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`);
const lessonsN = (tracks) => { const n = tracks.flatMap((t) => CAT[t]).filter((c) => lessonVisible(c.id)).length; return n ? arN(n, "درس واحد", "درسان", "دروس", "درساً") : "دروس"; };
const PARTS_N = arN(PCAT.length, "قطعة واحدة", "قطعتان", "قطع", "قطعة"), modsN = (t) => arN(new Set(CAT[t].map((c) => c.module)).size, "وحدة واحدة", "وحدتان", "وحدات", "وحدة");
const partName = Object.fromEntries(PCAT.map((p) => [p.id, p.name_ar]));
const DIAGRAMS = fs.existsSync(path.join(ROOT, "site/v2/diagrams")) ? fs.readdirSync(path.join(ROOT, "site/v2/diagrams")).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)) : [];

// ---------- assets: /v2/<hash>/ (bundled with esbuild: three.js 0.187 + the viewer + the cockpit, minified)
const SRC = path.join(ROOT, "site/v2"); const tmp = process.env.PAGES_OUT ? OUT + "-v2" : path.join(ROOT, "build/v2"); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
const entries = ["common.js", "viewer/main.js", "cockpit/main.js", "flight/main.js"].filter((f) => fs.existsSync(path.join(SRC, f)));
// "birjis:facts": the facts the cockpit shows, content/facts + facts.d merged by the same rule as paid.mjs (loadFacts), as {key:{value,unit,status}}
// (with value_en / unit_en where a fact has them: paid.mjs factOut)
const factsModule = { name: "birjis-facts", setup(b) { b.onResolve({ filter: /^birjis:facts$/ }, (a) => ({ path: a.path, namespace: "birjis" }));
  b.onLoad({ filter: /.*/, namespace: "birjis" }, () => ({ loader: "json", contents: JSON.stringify(Object.fromEntries(loadFacts().map((f) => [f.key, (({ source_id, ...x }) => x)(factOut(f))]))) })); } };
await esbuild.build({ entryPoints: entries.map((f) => path.join(SRC, f)), outdir: tmp, outbase: SRC, bundle: true, format: "esm", splitting: true, minify: true, charset: "utf8", target: ["es2020", "chrome80", "safari14"],
  alias: { three: path.join(ROOT, "node_modules/three-v2/build/three.module.js") }, plugins: [factsModule, viewerValues(ROOT), flightData(ROOT)], chunkNames: "chunks/[name]-[hash]", legalComments: "linked", logLevel: "warning" });
fs.copyFileSync(path.join(SRC, "base.css"), path.join(tmp, "base.css"));
if (DIAGRAMS.length) { fs.mkdirSync(path.join(tmp, "diagrams"), { recursive: true }); for (const d of DIAGRAMS) fs.copyFileSync(path.join(SRC, "diagrams", d + ".svg"), path.join(tmp, "diagrams", d + ".svg")); }
for (const extra of ["viewer/poster.svg", "flight/flight.css", "flight/play.css", "flight/endcard.css"]) if (fs.existsSync(path.join(SRC, extra))) { fs.mkdirSync(path.dirname(path.join(tmp, extra)), { recursive: true }); fs.copyFileSync(path.join(SRC, extra), path.join(tmp, extra)); }
// the official accounts, [name, address]: empty until the owner gives the addresses (the footer and /contact/ then say nothing about them)
const SOCIAL = [];
const SITE_DATA = { hotspots: Object.fromEntries(rd("content/c172/cockpit.json").hotspots.map((h) => [h.id, h.name_ar])), live: [...CAT.engineer, ...CAT.pilot].map((c) => c.id).filter((id) => lessonVisible(id)), google: !!CFG.google_client_id,
  sources: Object.fromEntries(SOURCES.map((s) => [s.id, { title: s.title, url: s.url, license: s.license }])), parts: partName, diagrams: DIAGRAMS,
  modules: Object.fromEntries(["engineer", "pilot"].flatMap((t) => [...new Set(CAT[t].map((c) => c.module))].map((m) => [m, CAT[t].filter((c) => c.module === m).map((c) => c.id)]))) };
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const H = crypto.createHash("sha256"); for (const f of walk(tmp).sort()) H.update(path.relative(tmp, f) + fs.readFileSync(f)); H.update(JSON.stringify(SITE_DATA));
const HASH = H.digest("hex").slice(0, 10), ASSET = `/v2/${HASH}/`;
fs.writeFileSync(path.join(tmp, "site-data.js"), `window.BIRJIS_SOURCES=${JSON.stringify(SITE_DATA.sources)};window.BIRJIS_PARTS=${JSON.stringify(SITE_DATA.parts)};window.BIRJIS_DIAGRAMS=${JSON.stringify(SITE_DATA.diagrams)};window.BIRJIS_MODULES=${JSON.stringify(SITE_DATA.modules)};window.BIRJIS_ASSET=${JSON.stringify(ASSET)};window.BIRJIS_HOTSPOTS=${JSON.stringify(SITE_DATA.hotspots)};window.BIRJIS_LIVE=${JSON.stringify(SITE_DATA.live)};window.BIRJIS_GOOGLE=${SITE_DATA.google};`);
fs.rmSync(path.join(OUT, "v2"), { recursive: true, force: true }); fs.rmSync(path.join(OUT, "c172"), { recursive: true, force: true }); /* every page under /c172/ is made below: a lesson page left by an earlier drafts build must not stay */ fs.cpSync(tmp, path.join(OUT, "v2", HASH), { recursive: true });

// ---------- page shell
const NAV = [["/", "التطبيق"], ...SECTIONS.map((s) => [s.path + "/", s.id === 3 ? "A380 و747" : s.name_ar])];
for (const s of rd("content/sections.json")) if (s.visible === false) fs.rmSync(path.join(OUT, s.path.replace(/^\//, "")), { recursive: true, force: true });   // pages of an earlier build
const FONT_PRELOAD = ["ibm-plex-sans-arabic-arabic-400-normal.woff2", "ibm-plex-sans-arabic-arabic-700-normal.woff2"];
const fontFaces = () => { const f = []; for (const [w, ws] of [[400, "400"], [500, "500"], [600, "600"], [700, "700"]]) for (const [sub, ur] of [["arabic", "U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC"], ["latin", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"]])
  f.push(`@font-face{font-family:'IBM Plex Sans Arabic';font-style:normal;font-display:swap;font-weight:${w};src:url(/vendor/fonts/ibm-plex-sans-arabic-${sub}-${ws}-normal.woff2) format('woff2');unicode-range:${ur}}`);
  f.push("@font-face{font-family:'IBM Plex Mono';font-style:normal;font-display:swap;font-weight:400;src:url(/vendor/fonts/ibm-plex-mono-latin-400-normal.woff2) format('woff2')}"); return f.join(""); };
// the error card's buttons and the service worker's registration (tools/rescue/rescue.js), inline in every page of the site
const RESCUE = esbuild.transformSync(fs.readFileSync(path.join(ROOT, "tools/rescue/rescue.js"), "utf8"), { minify: true, target: "es5", charset: "utf8", legalComments: "none" }).code.trim();
// head: the first script of a page that opens inside the app instead (cockpit_head.mjs): its canonical address is then the app's, and its own
// scripts wait for that script's word. app: the manifest the page is installed by
function page({ title, desc, p, body, jsonld, noindex, scripts = [], styles = [], ogType = "website", crumbs, head = "", app = "/manifest.webmanifest" }) {
  const canon = head ? URL0 : URL0 + p.replace(/^\//, ""), t = title.includes("بيرجس") ? title : `${title} | بيرجس`;
  const nav = NAV.map(([h, l]) => `<a href="${h}"${(h !== "/" && p.startsWith(h)) ? ' aria-current="page"' : ""}>${l}</a>`).join("");
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
${head ? head + "\n" : ""}<title>${esc(t)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex,nofollow">' : `<link rel="canonical" href="${esc(canon)}">`}
<meta name="theme-color" content="#09090B">
<link rel="manifest" href="${app}">
<link rel="icon" href="/logo.png" type="image/png"><link rel="apple-touch-icon" href="/icons/icon-192.png">
<meta property="og:type" content="${ogType}"><meta property="og:site_name" content="بيرجس"><meta property="og:locale" content="ar_IQ">
<meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(canon)}"><meta property="og:image" content="${URL0}og.png">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(t)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${URL0}og.png">
${FONT_PRELOAD.map((f) => `<link rel="preload" href="/vendor/fonts/${f}" as="font" type="font/woff2" crossorigin>`).join("\n")}
<style>${fontFaces()}</style>
<link rel="stylesheet" href="${ASSET}base.css">
${styles.map((c) => `<link rel="stylesheet" href="${ASSET}${c}">\n`).join("")}${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>` : ""}
<script>${RESCUE}</script>
<script src="${ASSET}site-data.js" defer></script>
<script type="module" src="${ASSET}common.js"></script>
${scripts.map((s) => (head ? unlessGone(ASSET + s) : `<script type="module" src="${ASSET}${s}"></script>`)).join("\n")}
</head>
<body>
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>
<header class="top"><div class="wrap"><a class="brand" href="/" aria-label="بيرجس، الصفحة الرئيسية للتطبيق"><img src="/logo.png" alt="" width="30" height="30"><span>بيرجس</span></a>
<nav class="nav" aria-label="الأقسام">${nav}</nav><a class="acct" id="acctChip" href="/account/">تسجيل الدخول</a></div></header>
<main id="main"><div class="wrap">
${crumbs ? `<nav class="crumbs" aria-label="مسار الصفحة">${crumbs.map(([h, l], i) => (i < crumbs.length - 1 ? `<a href="${h}">${esc(l)}</a><span class="sep" aria-hidden="true">›</span>` : `<span aria-current="page">${esc(l)}</span>`)).join("")}</nav>` : ""}
${body}
</div></main>
<footer class="foot"><div class="wrap"><div class="cols">
<div><strong style="color:var(--ink)">بيرجس</strong><p>${JETS ? "تعلّم هندسة صيانة الطائرات والطيران بالعربية، بمجسّمات ثلاثية الأبعاد وقمرة تفاعلية." : "سيسنا 172 لطلبة الطيران بالعربية: مجسّم ثلاثي الأبعاد ودروس وقمرة تفاعلية."}</p></div>
<div><strong>الموقع</strong><ul><li><a href="/about/">من نحن</a></li><li><a href="/contact/">تواصل معنا</a></li><li><a href="/credits/">المصادر والاعتمادات</a></li></ul></div>
<div><strong>السياسات</strong><ul><li><a href="/privacy/">الخصوصية</a></li><li><a href="/terms/">الشروط</a></li></ul></div>
${SOCIAL.length ? `<div><strong>تابعنا</strong><ul>${SOCIAL.map(([n, u]) => `<li><a href="${esc(u)}" rel="noopener" target="_blank">${esc(n)}</a></li>`).join("")}</ul></div>\n` : ""}</div><p class="legal">${esc(NOT_AFFILIATED)}<br>${esc(NOTICE)}.</p></div></footer>
</body>
</html>
`;
}
const write = (p, html) => { const f = path.join(OUT, p.replace(/^\//, ""), p.endsWith(".html") ? "" : "index.html"); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
const PUBLIC = [];   // sitemap
const add = (p, html, prio = "0.6") => { write(p, html); if (prio) PUBLIC.push([p, prio]); };   // prio null: a page that sends its visitors on, not in the sitemap
const TRACK = { engineer: "مسار المهندس", pilot: "مسار الطيار" }, LEVEL = { beginner: "مبتدئ", intermediate: "متوسط", advanced: "متقدم" };
// lesson pages live at lowercase paths (/c172/lessons/engineer/e001/): Netlify answers an uppercase path with a 301 to the lowercase one,
// so the canonical, og:url, sitemap and every link use it (the JSON-LD names no lesson URL). Ids stay uppercase in the APIs, the content and data-lesson.
const lessonUrl = (id) => `/c172/lessons/${id[0] === "E" ? "engineer" : "pilot"}/${id.toLowerCase()}/`;
const PLANE = {   // original simple silhouettes (top view), not traced from any document
  c172: '<svg viewBox="0 0 320 180" aria-hidden="true"><g fill="none" stroke="#FFB23E" stroke-width="2.5" stroke-linejoin="round"><path d="M160 22c7 0 10 10 10 22v36h120c6 0 8 4 8 8v4c0 4-2 6-8 6H170v34l34 6c4 1 5 3 5 6v4H111v-4c0-3 1-5 5-6l34-6v-34H30c-6 0-8-2-8-6v-4c0-4 2-8 8-8h120V44c0-12 3-22 10-22z"/><path d="M150 14h20" stroke="#3CC4C6"/></g></svg>',
  b737: '<svg viewBox="0 0 320 180" aria-hidden="true"><g fill="none" stroke="#FFB23E" stroke-width="2.5" stroke-linejoin="round"><path d="M160 10c6 0 9 8 9 20v52l105 34v10l-105-18v38l26 14v8l-35-8-35 8v-8l26-14v-38L46 126v-10l105-34V30c0-12 3-20 9-20z"/><ellipse cx="108" cy="104" rx="6" ry="12" stroke="#3CC4C6"/><ellipse cx="212" cy="104" rx="6" ry="12" stroke="#3CC4C6"/></g></svg>',
  wide: '<svg viewBox="0 0 320 180" aria-hidden="true"><g fill="none" stroke="#FFB23E" stroke-width="2.5" stroke-linejoin="round"><path d="M160 6c8 0 12 10 12 24v46l130 46v12l-130-26v42l30 16v8l-42-10-42 10v-8l30-16v-42L18 134v-12l130-46V30c0-14 4-24 12-24z"/><g stroke="#3CC4C6"><ellipse cx="96" cy="112" rx="6" ry="11"/><ellipse cx="62" cy="122" rx="6" ry="11"/><ellipse cx="224" cy="112" rx="6" ry="11"/><ellipse cx="258" cy="122" rx="6" ry="11"/></g></g></svg>',
};
const secCard = (s, i) => `<article class="card sec rv" style="--i:${i}" data-sec="${s.id}" data-href="${s.path}/"><div class="art">${PLANE[s.id === 1 ? "c172" : s.id === 2 ? "b737" : "wide"]}</div>
<h3><a href="${s.path}/" style="color:inherit;text-decoration:none">${esc(s.name_ar)}</a></h3><p class="muted">${esc(s.summary_ar)}</p><div class="state"></div>
<div class="toolbar"><a class="btn" href="${s.path}/">استكشف القسم</a><a class="btn ghost buy" href="/account/#code">عندي كود</a></div></article>`;

// ---------- /c172/ hub
const c172 = SECTIONS.find((s) => s.id === 1);
const viewerBlock = `<section id="viewer" class="viewer" aria-label="مجسّم سيسنا 172 ثلاثي الأبعاد"><div id="v3d" class="v3d" data-parts="${esc(JSON.stringify(PCAT.map((p) => [p.id, p.name_ar, p.name_en, p.ata, p.group, p.schematic, PARTS[p.id]?.function_ar?.replace(/\{\{[^}]+\}\}/g, "") || "", !!PARTS[p.id]?.place_approx])))}">
<div class="poster"><div class="art" style="aspect-ratio:16/9;max-width:860px;margin:auto;display:grid;place-items:center">${PLANE.c172}</div><p class="muted" style="text-align:center">نموذج تعليمي تخطيطي · اسحب للتدوير · اضغط على أي جزء</p>
<p style="text-align:center"><button class="btn" id="v3dStart">ابدأ العرض ثلاثي الأبعاد</button></p></div></div>
<details class="mod"><summary>قائمة القطع (بديل نصي للمجسّم)</summary><ul class="items">${PCAT.map((p) => `<li><a href="/c172/parts/${p.id}/"><span class="id">${String(p.no).padStart(3, "0")}</span><span class="t">${esc(p.name_ar)} <small class="muted"><bdi>${esc(p.name_en)}</bdi></small></span>${p.schematic ? '<span class="chip">تخطيطي</span>' : ""}</a></li>`).join("")}</ul></details>
<p class="muted" style="font-size:13px">المجسّم أصلي مرسوم بالكود لبيرجس (بلا شعارات). القطع الداخلية مرسومة تخطيطياً للتعليم.</p></section>`;
add("/c172/", page({ title: `سيسنا 172 لطلبة الطيران: ${lessonsN(["engineer", "pilot"])} و${PARTS_N} تفاعلية`, desc: `سيسنا 172 في بيرجس لطلبة الطيران: ${lessonsN(["engineer", "pilot"])} بمسارَي المهندس والطيار، و${PARTS_N} على مجسّم ثلاثي الأبعاد، وقمرة G1000 NXi-style تفاعلية.`, p: "/c172/",
  scripts: entries.includes("viewer/main.js") ? ["viewer/main.js"] : [],
  jsonld: { "@context": "https://schema.org", "@type": "Course", name: "سيسنا 172 — بيرجس", description: c172.summary_ar, inLanguage: "ar", provider: { "@type": "Organization", name: "بيرجس", url: URL0 },
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: "P1Y" } },
  body: `<section class="hero">${SECTIONS.length > 1 ? '<span class="eyebrow rv">القسم 1</span>' : ""}<h1 class="rv" style="--i:1">سيسنا 172 من الداخل والخارج</h1>
<p class="lead rv" style="--i:2">لطلبة الطيران: مجسّم ثلاثي الأبعاد عليه ${PARTS_N} مسمّاة، و${lessonsN(["engineer", "pilot"])} بمسارَي المهندس والطيار، وقمرة تتعلم فيها كل زر. الدروس وتفاصيل القطع تنفتح بكود تفعيل.</p>
<div class="toolbar rv" style="--i:3"><a class="btn" href="#viewer">شغّل المجسّم ثلاثي الأبعاد</a><a class="btn ghost" href="/?ac=c172">افتح في التطبيق</a><a class="btn ghost" href="/c172/lessons/#engineer">دروس المهندس (${CAT.engineer.length})</a><a class="btn ghost" href="/c172/lessons/#pilot">دروس الطيار (${CAT.pilot.length})</a><a class="btn ghost" href="/#c172-cockpit">القمرة</a><a class="btn ghost" href="/c172/parts/">القطع</a></div>
${Object.keys(LESSONS).some(lessonVisible) ? "" : '<p class="muted">الدروس قيد المراجعة: عناوينها ظاهرة الآن، وتُفتح بعد أن يراجعها مهندس أو طيار مؤهل.</p>'}</section>
${viewerBlock}
<h2>مساراتك</h2><div class="grid">
<a class="card rv" style="--i:1;text-decoration:none;color:inherit" href="/c172/lessons/#engineer"><h3>مسار المهندس</h3><p class="muted">${lessonsN(["engineer"])} في الوثائق والفحوصات والهياكل والتحكم والمحرك والوقود والكهرباء، مرتبة على فصول ATA.</p><span class="chip">${modsN("engineer")}</span></a>
<a class="card rv" style="--i:2;text-decoration:none;color:inherit" href="/c172/lessons/#pilot"><h3>مسار الطيار</h3><p class="muted">${lessonsN(["pilot"])} من الديناميكا الهوائية إلى الطوارئ، مرتبة على مهام ACS للطيار الخاص.</p><span class="chip">${modsN("pilot")}</span></a>
<a class="card rv" style="--i:3;text-decoration:none;color:inherit" href="/#c172-cockpit"><h3>القمرة</h3><p class="muted">قمرة واحدة ثلاثية الأبعاد بشاشتَي G1000 NXi-style، تعمل فيها المفاتيح والمقابض والراديو والطيار الآلي: استكشاف واختبار وقائمة فحص ومحاكاة وأعطال، ومهمات ورحلة كاملة وطيران حر ودفتر الطيار.</p></a></div>
<h2>عندك كود؟</h2><div class="grid">${secCard(c172, 0)}</div>` }), "0.9");

// ---------- lessons catalog + pages
const catBody = ["engineer", "pilot"].map((t) => { const mods = [...new Set(CAT[t].map((c) => c.module))];
  return `<div data-track="${t}" id="${t}"${t === "pilot" ? " hidden" : ""}><div class="mods">${mods.map((m, mi) => { const items = CAT[t].filter((c) => c.module === m);
    return `<details class="mod"${mi === 0 ? " open" : ""}><summary><span class="chip"><bdi>${m}</bdi></span><span>${inline(items[0].module_title_ar)}</span></summary><ul class="items">${items.map((c) => {
      const L = LESSONS[c.id], vis = lessonVisible(c.id), tag = FREE.has(c.id) ? '<span class="chip ok">مجاني</span>' : '<span class="chip lock">يحتاج كود</span>';
      const st = !L ? '<span class="chip lock">قيد الإعداد</span>' : !vis ? '<span class="chip draft">قيد المراجعة</span>' : L.status === "draft" ? '<span class="chip draft">مسودة</span>' : "";
      return vis ? `<li data-done="${c.id}"><a href="${lessonUrl(c.id)}"><span class="id">${c.id}</span><span class="t">${esc(c.title_ar)}</span>${st}${tag}</a></li>`
        : `<li><span class="na"><span class="id">${c.id}</span><span class="t">${esc(c.title_ar)}</span>${st}</span></li>`; }).join("")}</ul></details>`; }).join("")}</div></div>`; }).join("");
add("/c172/lessons/", page({ title: "دروس سيسنا 172: مسار المهندس ومسار الطيار", desc: `${lessonsN(["engineer", "pilot"])} بالعربية عن سيسنا 172 لطلبة الطيران، بمسارَي المهندس والطيار، مع اختبارات وربط بالمجسّم والقمرة.`, p: "/c172/lessons/",
  crumbs: [["/c172/", "سيسنا 172"], ["/c172/lessons/", "الدروس"]],
  body: `<h1>دروس سيسنا 172</h1><p class="lead">الدروس تنفتح بكود قسم سيسنا <bdi>172</bdi>، وتُنشر بعد مراجعة مهندس أو طيار مؤهل.</p>
<div class="tabs" role="tablist"><button role="tab" aria-selected="true" data-for="engineer">مسار المهندس (${CAT.engineer.length})</button><button role="tab" aria-selected="false" data-for="pilot">مسار الطيار (${CAT.pilot.length})</button></div>
<p><input id="q" class="search" type="search" placeholder="ابحث في عناوين الدروس…" aria-label="ابحث في الدروس" dir="auto"></p>${catBody}
<script>if(location.hash==="#pilot")addEventListener("DOMContentLoaded",()=>document.querySelector('[data-for="pilot"]').click())</script>` }), "0.8");
for (const t of ["engineer", "pilot"]) CAT[t].forEach((c, i) => {
  if (!lessonVisible(c.id)) return; const L = LESSONS[c.id], free = FREE.has(c.id), url = lessonUrl(c.id);
  const prev = CAT[t][i - 1], next = CAT[t][i + 1];
  const ctx = { facts: FACTS, glossary: GLOSS, sources: SITE_DATA.sources, diagrams: new Set(DIAGRAMS), asset: ASSET, partName: (p) => partName[p], hotspotName: (h) => SITE_DATA.hotspots[h] };
  const meta = [TRACK[t], `<bdi>${c.module}</bdi> · ${esc(c.module_title_ar)}`, LEVEL[L.level], `${L.duration_min} دقيقة`, ...(L.ata || []).map((a) => `<bdi>ATA ${esc(a)}</bdi>`), ...(L.acs || []).map((a) => `<bdi>ACS ${esc(a)}</bdi>`)];
  add(url, page({ title: `${c.title_ar} (${c.id})`, desc: L.summary_ar, p: url, ogType: "article",
    crumbs: [["/c172/", "سيسنا 172"], ["/c172/lessons/", "الدروس"], [`/c172/lessons/#${t}`, TRACK[t]], [url, c.id]],
    jsonld: { "@context": "https://schema.org", "@type": "LearningResource", name: c.title_ar, alternateName: c.title_en, description: L.summary_ar, inLanguage: "ar", learningResourceType: "Lesson",
      educationalLevel: L.level, timeRequired: `PT${L.duration_min}M`, isAccessibleForFree: free, ...(free ? { teaches: L.objectives_ar } : {}),   /* the objectives are part of the paid lesson (PAID_FIELDS): a free lesson's only */
      isPartOf: { "@type": "Course", name: "سيسنا 172 — بيرجس", url: URL0 + "c172/" }, provider: { "@type": "Organization", name: "بيرجس", url: URL0 } },
    body: `<article class="lesson" data-lesson="${c.id}" data-section="1" data-free="${free ? 1 : 0}">
<h1>${esc(c.title_ar)}</h1><p class="en"><bdi>${esc(c.title_en)}</bdi> · <bdi>${c.id}</bdi></p>
<p id="draftBadge" ${L.status === "draft" ? "" : "hidden"}><span class="badge-draft">مسودة قيد المراجعة</span></p>
<div class="meta">${meta.map((m) => `<span class="chip">${m}</span>`).join("")}${free ? '<span class="chip ok">مجاني</span>' : '<span class="chip lock">يحتاج كود</span>'}</div>
<p class="lead">${esc(L.summary_ar)}</p>
<div id="lessonBody">${free ? lessonBody(L, ctx) : `<noscript><p class="err">فعّل JavaScript لعرض الدرس.</p></noscript>`}</div>
<section id="askBox" class="card" data-ctx="${esc(`درس ${c.id}: ${c.title_ar}`)}" style="margin-top:24px"><h2 style="margin-top:0">اسأل ميسلون عن هذا الدرس</h2>
<form><textarea name="q" rows="3" maxlength="600" dir="auto" class="search" style="max-width:100%;width:100%" aria-label="سؤالك" placeholder="مثلاً: لماذا…؟"></textarea><div class="toolbar"><button class="btn">اسأل</button></div></form><p class="ans" aria-live="polite"></p></section>
<nav class="toolbar" aria-label="التنقل بين الدروس">${prev ? `<a class="btn ghost" href="${lessonVisible(prev.id) ? lessonUrl(prev.id) : "/c172/lessons/"}"><span class="dir-icon" aria-hidden="true">←</span> السابق: <bdi>${prev.id}</bdi></a>` : ""}${next ? `<a class="btn ghost" href="${lessonVisible(next.id) ? lessonUrl(next.id) : "/c172/lessons/"}">التالي: <bdi>${next.id}</bdi> <span class="dir-icon" aria-hidden="true">→</span></a>` : ""}</nav>
</article>` }), "0.7");
});

// ---------- parts catalog + pages (names are public; the detailed card opens with a code)
const groups = [...new Set(PCAT.map((p) => p.group))];
add("/c172/parts/", page({ title: `قطع سيسنا 172: ${PARTS_N} تفاعلية`, desc: `${PARTS_N} من هيكل سيسنا 172 ومحركها وأنظمتها، بأسمائها العربية والإنجليزية وفصول ATA، مع عرضها على المجسّم.`, p: "/c172/parts/",
  crumbs: [["/c172/", "سيسنا 172"], ["/c172/parts/", "القطع"]],
  body: `<h1>قطع سيسنا <bdi>172</bdi> <small class="muted">(<bdi>${PCAT.length}</bdi>)</small></h1><p class="lead">أسماء القطع ومكانها على المجسّم مفتوحة للجميع. البطاقة التفصيلية تنفتح بكود.</p><p><input id="q" class="search" type="search" placeholder="ابحث عن قطعة…" aria-label="ابحث عن قطعة" dir="auto"></p>
<div class="mods">${groups.map((g, gi) => { const items = PCAT.filter((p) => p.group === g); return `<details class="mod"${gi < 2 ? " open" : ""}><summary><span class="chip"><bdi>${g}</bdi></span>${esc(items[0].group_title_ar)}</summary><ul class="items">${items.map((p) => `<li><a href="/c172/parts/${p.id}/"><span class="id">${String(p.no).padStart(3, "0")}</span><span class="t">${esc(p.name_ar)} <small class="muted"><bdi>${esc(p.name_en)}</bdi></small></span><span class="chip"><bdi>ATA ${esc(p.ata)}</bdi></span>${p.schematic ? '<span class="chip">تخطيطي</span>' : ""}</a></li>`).join("")}</ul></details>`; }).join("")}</div>` }), "0.7");
for (const c of PCAT) { const P = PARTS[c.id]; const url = `/c172/parts/${c.id}/`;
  const fn = P?.function_ar ? inline(P.function_ar, FACTS) : "";
  add(url, page({ title: `${c.name_ar} (${c.name_en})`, desc: P?.function_ar?.replace(/\{\{[^}]+\}\}/g, "") || `${c.name_ar} في سيسنا 172: مكانها على المجسّم وفصل ATA ${c.ata}.`, p: url,
    crumbs: [["/c172/", "سيسنا 172"], ["/c172/parts/", "القطع"], [url, c.name_ar]],
    jsonld: { "@context": "https://schema.org", "@type": "LearningResource", name: `${c.name_ar} — ${c.name_en}`, inLanguage: "ar", learningResourceType: "Interactive part", isPartOf: { "@type": "Course", name: "سيسنا 172 — بيرجس" } },
    body: `<article class="lesson" data-part="${c.id}"><h1>${esc(c.name_ar)}</h1><p class="en"><bdi>${esc(c.name_en)}</bdi> · <bdi>ATA ${esc(c.ata)}</bdi> · القطعة ${c.no} من ${PCAT.length}</p>
<div class="meta"><span class="chip">${esc(c.group_title_ar.replace(/،.*$/, ""))}</span>${c.schematic ? '<span class="chip">تخطيطي (داخلية)</span>' : ""}${approxChip(P?.place_approx)}${c.verify ? '<span class="chip draft">قيد التحقق</span>' : ""}</div>
${fn ? `<p class="lead">${fn}</p>` : ""}
<a class="cta show3d" href="/c172/?parts=${c.id}#viewer"><span class="ic" aria-hidden="true">◎</span><span>اعرضها على الطائرة<small>${esc(c.name_ar)}</small></span></a>
<div id="partDetail"></div>
<section id="askBox" class="card" data-ctx="${esc(`قطعة سيسنا 172: ${c.name_ar} (${c.name_en})`)}" style="margin-top:24px"><h2 style="margin-top:0">اسأل ميسلون عن هذه القطعة</h2><form><textarea name="q" rows="3" maxlength="600" dir="auto" class="search" style="max-width:100%;width:100%" aria-label="سؤالك"></textarea><div class="toolbar"><button class="btn">اسأل</button></div></form><p class="ans" aria-live="polite"></p></section>
<p class="disclaimer">${esc(DISCLAIMER)}</p></article>` }), "0.5"); }

// ---------- the cockpit's two pages: the cockpit itself is inside the app (/#c172-cockpit). /c172/flight/ is the page the app shows in its frame
// (?embed=1), /c172/cockpit/ the old flat cockpit (?flat=1); opened alone, both go to the app (cockpit_head.mjs), so neither is in the sitemap
const TO_APP = '<noscript><p class="err">القمرة تحتاج JavaScript وتفتح داخل التطبيق: <a href="/#c172-cockpit">افتح القمرة</a>.</p></noscript>';
add("/c172/cockpit/", page({ title: "قمرة سيسنا 172 التفاعلية (G1000 NXi-style)", desc: "تعلّم كل جهاز ومفتاح في قمرة سيسنا 172: استكشاف، واختبار «أين الجهاز؟»، وقائمة الفحص، ومحاكاة بسيطة، وعروض الأعطال.", p: "/c172/cockpit/", head: flatHead(),
  scripts: entries.includes("cockpit/main.js") ? ["cockpit/main.js"] : [], crumbs: [["/c172/", "سيسنا 172"], ["/c172/cockpit/", "القمرة"]],
  body: `<h1>القمرة التفاعلية</h1><p class="muted">لوحة أصلية مرسومة لبيرجس بأسلوب <bdi>G1000 NXi-style</bdi> (وليست صورة لجهاز <bdi>Garmin</bdi>). <bdi>Garmin</bdi> و<bdi>G1000</bdi> علامتان تجاريتان لـ<bdi>Garmin Ltd.</bdi> أو شركاتها التابعة.</p>${TO_APP}<div id="cockpit" class="cockpit-app"><div class="skel"></div></div>` }), null);
if (entries.includes("flight/main.js")) add("/c172/flight/", page({ title: "القمرة: سيسنا 172 ثلاثية الأبعاد", app: "/flight.webmanifest", desc: "قمرة سيسنا 172 ثلاثية الأبعاد: المفاتيح والأذرع والمقابض والراديو والطيار الآلي الأساسي تعمل، والشاشات تتبع الأنظمة، ومفاتيح الشاشتين وصفحاتهما تعمل (الخريطة وخطة الطيران وصفحات المحرك). الاستكشاف مفتوح للجميع، والمهمات والرحلة الكاملة والطيران الحر تنفتح بكود.", p: "/c172/flight/", head: flightHead("/"),
  scripts: ["flight/main.js"], styles: ["flight/flight.css", "flight/play.css", "flight/endcard.css"], crumbs: [["/c172/", "سيسنا 172"], ["/c172/flight/", "الطيران"]],
  body: `<h1>القمرة</h1><p class="muted" id="flNotice">قيم تدريبية للعبة والتعليم، ليست بيانات تشغيل ولا بديلاً عن دليل الطائرة المعتمد</p><div id="flight" class="flight-app">${TO_APP}</div>` }), null);

// the airliner library (shared by sections 2 and 3): book and lesson titles are public, the text is served after the entitlement check
function libraryList() { const L = fs.existsSync(path.join(ROOT, "content/legacy/lessons.json")) ? rd("content/legacy/lessons.json") : null; if (!L) return "";
  const books = [...new Set(L.hand.map((h) => h.b))];
  return `<h2>المكتبة الهندسية (${L.hand.length} درساً في ${books.length} كتاباً)</h2><p class="muted">مشتركة بين القسمين 2 و3، وينفتح نصّها بكود أي واحد منهما. الدروس تُفتح داخل التطبيق.</p><div class="mods">${books.map((b, bi) => `<details class="mod"${bi === 0 ? " open" : ""}><summary>${esc(L.titles?.[b]?.ar || b)} <small class="muted"><bdi>${esc(L.titles?.[b]?.en || "")}</bdi></small></summary><ul class="items">${L.hand.filter((h) => h.b === b).map((h) => `<li><a href="/?tab=learn"><span class="id">${h.i + 1}</span><span class="t">${esc(h.ar)} <small class="muted"><bdi>${esc(h.en || "")}</bdi></small></span><span class="chip lock">يحتاج كود</span></a></li>`).join("")}</ul></details>`).join("")}</div>`; }
// ---------- sections 2 and 3
for (const s of SECTIONS.filter((x) => x.id !== 1)) add(s.path + "/", page({ title: `${s.name_ar}: القسم ${s.id}`, desc: s.summary_ar, p: s.path + "/",
  body: `<section class="hero"><span class="eyebrow">القسم ${s.id}</span><h1>${esc(s.name_ar)}</h1><p class="lead">${esc(s.summary_ar)}</p>
<div class="toolbar"><a class="btn" href="/?ac=${s.aircraft[0]}">افتح المجسّم في التطبيق</a>${s.aircraft[1] ? `<a class="btn ghost" href="/?ac=${s.aircraft[1]}">${s.aircraft[1] === "b747" ? "بوينغ 747" : s.aircraft[1]}</a>` : ""}<a class="btn ghost" href="${s.path}/cockpit/">القمرة (المناطق)</a></div></section>
<div class="grid">${secCard(s, 0)}</div>${libraryList()}` }), "0.7");

// ---------- zone-level cockpits of sections 2 and 3 (content/zones.json): five zones, plain links (no script needed)
const ZONES = rd("content/zones.json"), ZN = { overhead: "اللوحة العلوية", glareshield: "الطيار الآلي وEFIS", displays: "الشاشات الرئيسية", pedestal: "المنصة الوسطى", controls: "أدوات تحكم الطيار" };
function zoneSvg(id, A) { const z = (k, x, y, w, h, extra = "") => `<a href="#${id}-${k}" aria-label="${ZN[k]}"><rect class="zn" x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/>${extra}<text x="${x + w / 2}" y="${y + h / 2 + 6}" text-anchor="middle">${ZN[k]}</text></a>`;
  const ctl = A.yoke ? [180, 720].map((x) => `<path d="M${x - 70} 470 q0 -40 30 -46 h80 q30 6 30 46" class="zl"/>`).join("") : [120, 780].map((x) => `<rect x="${x}" y="380" width="22" height="70" rx="10" class="zl"/>`).join("");
  return `<svg viewBox="0 0 900 480" class="zsvg" dir="ltr" role="group" aria-label="مناطق قمرة ${A.name_ar}">${z("overhead", 200, 10, 500, 70)}${z("glareshield", 140, 100, 620, 50)}${z("displays", 60, 165, 780, 150)}${z("pedestal", 340, 330, 220, 140)}${z("controls", 60, 340, 250, 130, ctl)}</svg>`; }
const zoneBlock = (id) => { const A = ZONES.aircraft[id]; return `<section id="${id}" class="zone"><h2>${esc(A.name_ar)}</h2><p class="lead">${esc(A.intro_ar)}</p>${zoneSvg(id, A)}
${Object.entries(A.zones).map(([k, t]) => `<section id="${id}-${k}" class="card" style="margin:12px 0"><h3 style="margin-top:0">${ZN[k]}</h3><p>${inline(t, FACTS)}</p></section>`).join("")}</section>`; };
const zcss = `<style>.zsvg{width:100%;height:auto;background:#1b1d21;border:1px solid var(--line);border-radius:var(--r2)}.zsvg .zn{fill:#2a2d33;stroke:#4a4e55;stroke-width:2;transition:fill .2s}.zsvg a:hover .zn,.zsvg a:focus .zn{fill:#3a3020;stroke:#ffb23e}.zsvg text{fill:#e8e8ea;font:600 18px var(--font)}.zsvg .zl{fill:none;stroke:#8a8f98;stroke-width:10;stroke-linecap:round}</style>`;
if (SHOWN(2)) add("/b737/cockpit/", page({ title: "قمرة بوينغ 737 (المناطق)", desc: "مناطق قمرة الـ737 الخمس: اللوحة العلوية، الطيار الآلي، الشاشات، المنصة الوسطى، والمقود.", p: "/b737/cockpit/", crumbs: [["/b737/", "بوينغ 737"], ["/b737/cockpit/", "القمرة"]],
  body: `${zcss}<h1>قمرة بوينغ 737</h1><p class="muted">مخطط تعليمي على مستوى المناطق، وليس صورة لقمرة حقيقية. اضغط أي منطقة.</p>${zoneBlock("b737")}<p class="disclaimer">${esc(DISCLAIMER)}</p>` }), "0.5");
if (SHOWN(3)) add("/a380-b747/cockpit/", page({ title: "قمرتا A380 و747-400 (المناطق)", desc: "مناطق قمرتي إيرباص A380 وبوينغ 747-400: العصا الجانبية مقابل المقود، والشاشات، واللوحة العلوية.", p: "/a380-b747/cockpit/", crumbs: [["/a380-b747/", "A380 و747"], ["/a380-b747/cockpit/", "القمرة"]],
  body: `${zcss}<h1>قمرتا A380 و747-400</h1><p class="muted">مخططات تعليمية على مستوى المناطق. لاحظ الفرق بين عصا Airbus الجانبية ومقود Boeing.</p><nav class="toolbar"><a class="btn ghost" href="#a380">A380</a><a class="btn ghost" href="#b747">747-400</a></nav>${zoneBlock("a380")}${zoneBlock("b747")}<p class="disclaimer">${esc(DISCLAIMER)}</p>` }), "0.5");

// ---------- account, admin, info pages
add("/account/", page({ title: "حسابي", desc: "كود التفعيل، والأقسام المفتوحة على حسابك، ورحلتك التعليمية.", p: "/account/", noindex: true, body: `<h1>حسابي</h1><div id="account"><div class="skel"></div></div>` }));
PUBLIC.pop();
add("/admin/", page({ title: "لوحة الأكواد", desc: "أكواد التفعيل: توليدها وحالتها وإلغاؤها وسجل المحاولات.", p: "/admin/", noindex: true, body: `<h1>لوحة الأكواد</h1><div id="admin"><div class="skel"></div></div>` })); PUBLIC.pop();
const srcList = (lic) => SOURCES.filter((s) => s.license === lic && s.url).map((s) => `<li><a href="${esc(s.url)}" rel="noopener nofollow" target="_blank"><bdi>${esc(s.id)}</bdi>${s.title !== s.id ? ` — <bdi>${esc(s.title)}</bdi>` : s.publisher ? ` — <bdi>${esc(s.publisher)}</bdi>` : ""}</a></li>`).join("");
const info = (p, title, desc, html) => add(p, page({ title, desc, p, body: `<div class="prose"><h1>${esc(title)}</h1>${html}</div>` }), "0.3");
info("/credits/", "المصادر والاعتمادات", "مصادر محتوى بيرجس وتراخيص الخطوط والمكتبات والمجسّمات.", `<p>${esc(NOT_AFFILIATED)}</p>
<h2>مصادر حكومية عامة (تُترجم وتُكيَّف مع ذكر المصدر)</h2><p class="muted">أعمال حكومية أمريكية بلا حقوق نشر (<bdi>17 U.S.C. §105</bdi>).</p><ul>${srcList("us-gov-public-domain")}</ul>
<h2>مراجع للحقائق فقط</h2><p class="muted">وثائق محمية: أخذنا منها حقائق وأرقاماً وأسماء فقط وأعدنا صياغتها بكلماتنا، بلا نسخ لنصوص أو جداول أو أشكال أو قوائم فحص.</p><ul>${srcList("copyrighted-facts-only")}</ul>
<h2>المجسّمات ثلاثية الأبعاد</h2><p>${JETS ? "مجسّمات بيرجس الحالية (سيسنا 172، 737-800، 747-400، A380) أصلية مرسومة بالكود" : "مجسّم سيسنا 172 في بيرجس أصلي مرسوم بالكود"}، بلا شعارات أو علامات تسجيل. عند إضافة أي مجسّم بترخيص CC BY سيُذكر هنا مؤلفه ورابطه والتعديلات.</p>
<h2>البرمجيات والخطوط</h2><ul><li><bdi>three.js</bdi> — رخصة MIT.</li><li>خط <bdi>IBM Plex Sans Arabic</bdi> و<bdi>IBM Plex Mono</bdi> — رخصة SIL Open Font License 1.1 (<a href="/vendor/fonts/ibm-plex-sans-arabic-LICENSE.txt">النص</a>).</li></ul>`);
info("/about/", "من نحن", "بيرجس: موقع عربي لتعليم هندسة صيانة الطائرات والطيران.", `<p>بيرجس موقع عربي لتعليم هندسة صيانة الطائرات والطيران، صُنع في بغداد لطلبة الطيران العرب.</p><p>${JETS ? "نشرح الطائرة قطعةً قطعة على مجسّمات ثلاثية الأبعاد" : "نشرح سيسنا 172 قطعةً قطعة على مجسّم ثلاثي الأبعاد"}، وبدروس مكتوبة بالعربية الواضحة ومربوطة بمصادر رسمية عامة، مع قمرة تفاعلية.</p><p class="disclaimer">${esc(NOTICE)}. ${esc(DISCLAIMER)}</p>`);
// the owner's contact, the same one the app's «منو بيرجس؟» section shows (src/js/098-p9q~ab.js), read here so it is kept in one place
const AB = Object.fromEntries([...fs.readFileSync(path.join(ROOT, "src/js/098-p9q~ab.js"), "utf8").matchAll(/\b(AB_PHONE|AB_TEL|AB_MAIL)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const contactWays = [AB.AB_MAIL && `<li>البريد: <a href="mailto:${esc(AB.AB_MAIL)}"><bdi>${esc(AB.AB_MAIL)}</bdi></a></li>`, AB.AB_PHONE && `<li>الهاتف: <a href="tel:${esc(AB.AB_TEL || AB.AB_PHONE)}"><bdi>${esc(AB.AB_PHONE)}</bdi></a></li>`].filter(Boolean).join("");
info("/contact/", "تواصل معنا", "طرق التواصل مع فريق بيرجس.", `<p>لطلب كود تفعيل، أو سؤال عن كودك، أو تصحيح معلومة في درس:</p>${contactWays ? `<ul>${contactWays}</ul>` : ""}${SOCIAL.length ? `<p>وحسابات بيرجس الرسمية:</p><ul id="social">${SOCIAL.map(([n, u]) => `<li><a href="${esc(u)}" rel="noopener" target="_blank">${esc(n)}</a></li>`).join("")}</ul>` : ""}<p>وجدت خطأً تقنياً في درس؟ اذكر رقم الدرس (مثل <bdi>E014</bdi>) والجملة، وسنراجعه مع مهندس مؤهل.</p>`);
const draftNote = '<p class="callout warn"><strong class="ct">مسودة</strong>هذه الصفحة مسودة يراجعها مالك الموقع (ويُفضّل مستشار قانوني).</p>';
info("/privacy/", "سياسة الخصوصية", "ما الذي يحفظه بيرجس عنك وكيف.", `${draftNote}<h2>ما نحفظه</h2><ul><li>بريدك الإلكتروني واسمك (إن أدخلته) وكلمة سر مشفّرة بطريقة لا يمكن عكسها (scrypt)، أو معرّف حساب Google إن دخلت به.</li><li>الأقسام المفتوحة على حسابك وتواريخها، والأكواد التي فعّلتها.</li><li>سجل محاولات إدخال الكود (الوقت والحساب والنتيجة، بلا نص الكود) لمدة 90 يوماً، لحماية الأكواد من التخمين.</li><li>تقدّمك في الدروس إن كنت مسجّلاً.</li></ul><h2>على جهازك</h2><p>ملاحظاتك ورسوماتك في «الدفتر» وتسجيلاتك تبقى على جهازك ولا تُرفع. الكاميرا والمايكروفون لا يعملان إلا بضغطك.</p><h2>ميسلون</h2><p>إن سألت ميسلون على الخادم يُرسل سؤالك (وصورة الكاميرا إن أرفقتها) لمزوّد الذكاء الاصطناعي للإجابة فقط.</p><h2>الحذف</h2><p>راسلنا لحذف حسابك وبياناتك.</p>`);
info("/terms/", "الشروط", "شروط استخدام بيرجس وأكواد التفعيل.", `${draftNote}<ul><li>${esc(DISCLAIMER)}</li><li>كل قسم ينفتح بكود تفعيل من إدارة بيرجس. الكود لطالب واحد، ويرتبط بأول حساب يفعّله، ولا يُنقل إلى حساب آخر.</li><li>يحق لإدارة بيرجس إلغاء كود نُشر أو أُعطي لأكثر من شخص.</li><li>الحساب شخصي، ولا تشارك بيانات دخولك.</li><li>لا يجوز نسخ الدروس أو إعادة نشرها.</li><li>قد نحدّث المحتوى ونصحّحه باستمرار.</li></ul>`);

// ---------- 404
write("/404.html", page({ title: "الصفحة غير موجودة", desc: "هذه الصفحة غير موجودة في بيرجس.", p: "/404.html", noindex: true,
  body: `<section class="hero"><h1>الصفحة غير موجودة</h1><p class="lead">ربما تغيّر الرابط، أو ما زال الدرس قيد المراجعة، أو أن جهازك يحتفظ بنسخة قديمة من الموقع.</p>
<div class="toolbar"><button type="button" class="btn" data-rescue="reload">إعادة التحميل</button><button type="button" class="btn ghost" data-rescue="clear">مسح النسخة المحفوظة</button></div>
<p class="muted">تقدّمك ودفترك وتسجيل دخولك تبقى كما هي.</p><p class="muted" role="status" data-rescue-msg></p>
<ul><li><a href="/">افتح التطبيق</a></li><li><a href="/c172/">سيسنا <bdi>172</bdi></a></li><li><a href="/c172/lessons/">قائمة الدروس</a></li></ul></section>` }));

// ---------- PWA: manifest + icons (made from logo.png)
// icons are committed in tools/pwa-icons (made once from logo.png with PIL; the Netlify build image has no PIL)
fs.mkdirSync(path.join(OUT, "icons"), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, "tools/pwa-icons"))) fs.copyFileSync(path.join(ROOT, "tools/pwa-icons", f), path.join(OUT, "icons", f));
const manifest = (file, own) => fs.writeFileSync(path.join(OUT, file), JSON.stringify({ lang: "ar", dir: "rtl", ...own, background_color: "#09090B", theme_color: "#09090B",
  icons: [192, 512].flatMap((s) => [{ src: `/icons/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose: "any" }, { src: `/icons/maskable-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose: "maskable" }]) }, null, 1));
// Two apps, because a manifest's display and orientation hold for every page in its scope. The site's own (scope "/") has the lessons, read
// upright, so it says nothing of the orientation and keeps the phone's status bar: a flight inside it asks for the whole screen and the
// sideways turn when it begins and gives both back when it ends (src/js/186t ck3Full). The flight page alone (?solo=1) can be put on the home
// screen as a game of its own: full screen and sideways from the start. display_override is read first where a browser knows it; the others
// (iOS among them, which has neither the full screen nor the orientation of a manifest) fall back to a plain window
manifest("manifest.webmanifest", { name: "بيرجس — سيسنا 172 التفاعلية لطلبة الطيران", short_name: "بيرجس", start_url: "/", scope: "/", display: "standalone", description: "مجسّم سيسنا 172 ثلاثي الأبعاد ودروس وقمرة تفاعلية، بالعربية لطلبة الطيران." });
if (entries.includes("flight/main.js")) manifest("flight.webmanifest", { id: "/c172/flight/", name: "بيرجس — القمرة", short_name: "القمرة", start_url: "/c172/flight/?solo=1", scope: "/c172/flight/", display: "fullscreen", display_override: ["fullscreen", "standalone"], orientation: "landscape",
  description: "قمرة سيسنا 172 ثلاثية الأبعاد: استكشاف ومهمات وطيران حر. للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة." });

// ---------- sitemap (the app + every public v2 page)
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${URL0}</loc><lastmod>${today}</lastmod><priority>1.0</priority></url>\n${PUBLIC.map(([p, pr]) => `<url><loc>${URL0}${p.replace(/^\//, "")}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join("\n")}\n</urlset>\n`);
// headers: the hashed asset folder never changes
const hf = path.join(OUT, "_headers"); let hd = fs.readFileSync(hf, "utf8"); if (!hd.includes("/v2/*")) hd += "\n# v2 assets: the folder name is a content hash\n/v2/*\n  Cache-Control: public, max-age=31536000, immutable\n/icons/*\n  Cache-Control: public, max-age=604800\n/manifest.webmanifest\n  Cache-Control: public, max-age=3600\n/flight.webmanifest\n  Cache-Control: public, max-age=3600\n"; fs.writeFileSync(hf, hd);
console.log(`pages: ${PUBLIC.length} public + account/admin/404 · lessons shown ${Object.keys(LESSONS).filter(lessonVisible).length} (drafts ${DRAFTS ? "shown" : "hidden"}) · assets ${ASSET}`);
