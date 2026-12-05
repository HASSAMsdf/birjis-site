#!/usr/bin/env node
// Takes the PAID text of the airliner library (274 lessons, sections 2 and 3) out of the website's page (dist/site/index.html)
// and puts it in build/paid/legacy.json, which only the content function serves to entitled users. The first lesson of every
// book stays free in the page. The Claude copy (dist/aircraft-atlas.html) is not touched.
//   hand-written lessons: the values of intro / note / quiz / eq / ref become null in the page (found with acorn, matched by title);
//   data books (dlRegisterBook): the deflated lessons array keeps only lesson 0; the full array goes to the paid file.
//   English: the translations of those lessons leave the page's compressed dictionary (ILDATA) and are served with the lesson.
// The runtime side is src/js/186f-x_legacy_paid.js (fetches /api/legacy/... when an entitled user opens a lesson).
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { fileURLToPath } from "node:url";
import * as acorn from "acorn"; import { c7KeysIn, isC7Book } from "./legacy_c7.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), SITE = path.join(ROOT, "dist/site"), PAGE = path.join(SITE, "index.html");
let html = fs.readFileSync(PAGE, "utf8");
if (html.includes('<head>\n<meta name="birjis-legacy" content="split">')) { console.log("legacy split: already done"); process.exit(0); }

// 1) the lessons' text, extracted once from the running page by tools/pages/legacy_extract.mjs (committed; the build has no browser)
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, "content/legacy/lessons.json"), "utf8")); RT.books = {};
// the Cessna 172 books (c7e/c7p) are section 1, never the airliner library: a c7 key here means an older extractor wrote the file
const c7 = c7KeysIn(RT); if (c7.length) { console.error(`legacy split FAILED: content/legacy/lessons.json holds Cessna 172 books (${c7.join(", ")}); run npm run legacy:extract again`); process.exit(1); }
// 2) find the literals in the page's script and blank the paid values
const sStart = html.lastIndexOf("<script>") + "<script>".length, sEnd = html.indexOf("</script>", sStart), code = html.slice(sStart, sEnd);
const ast = acorn.parse(code, { ecmaVersion: "latest", sourceType: "script", allowHashBang: true });
const str = (n) => (n && n.type === "Literal" && typeof n.value === "string" ? n.value : n && n.type === "TemplateLiteral" && !n.expressions.length ? n.quasis[0].value.cooked : null);
const prop = (o, k) => o.properties.find((p) => p.type === "Property" && !p.computed && ((p.key.type === "Identifier" && p.key.name === k) || (p.key.type === "Literal" && p.key.value === k)));
const byTitle = new Map(RT.hand.map((h) => [h.ar + "|" + h.en, h]));
const edits = [], seen = new Set(), books = {};
(function walk(n) {
  if (!n || typeof n.type !== "string") return;
  if (n.type === "ObjectExpression" && prop(n, "ar") && prop(n, "intro")) {
    const h = byTitle.get(str(prop(n, "ar").value) + "|" + str(prop(n, "en")?.value));
    if (h && h.i > 0 && !seen.has(h.b + ":" + h.i)) { seen.add(h.b + ":" + h.i); for (const k of ["intro", "note", "quiz", "eq", "ref"]) { const p = prop(n, k); if (p) edits.push([p.value.start, p.value.end, "null"]); } }
  }
  if (n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "dlRegisterBook" && n.arguments[0]?.type === "ObjectExpression") {
    const o = n.arguments[0], id = str(prop(o, "id")?.value), rt = RT.books[id];
    if (id && rt && !isC7Book(id)) { const free = JSON.stringify(rt.arr.slice(0, 1)), z = zlib.deflateRawSync(Buffer.from(free, "utf8"), { level: 9 }).toString("base64");
      const pz = prop(o, "z"), pn = prop(o, "zn"), pr = prop(o, "raw");
      if (pz) edits.push([pz.value.start, pz.value.end, JSON.stringify(z)]); if (pn) edits.push([pn.value.start, pn.value.end, String(Buffer.byteLength(free))]); if (pr) edits.push([pr.value.start, pr.value.end, JSON.stringify(free)]);
      books[id] = JSON.stringify(rt.arr); }
  }
  for (const k in n) { const v = n[k]; if (k === "parent") continue; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object" && typeof v.type === "string") walk(v); }
})(ast);
const paidHand = RT.hand.filter((h) => h.i > 0), missing = paidHand.filter((h) => !seen.has(h.b + ":" + h.i));
const missingBooks = Object.keys(RT.books).filter((k) => !books[k]);
if (missing.length || missingBooks.length) { console.error(`legacy split FAILED: ${missing.length} hand-written lessons not found as literals (${missing.slice(0, 5).map((h) => h.b + ":" + h.i).join(", ")}), books not found: ${missingBooks.join(", ")}`); process.exit(1); }
edits.sort((a, c) => c[0] - a[0]); let out = code; for (const [s, e, r] of edits) out = out.slice(0, s) + r + out.slice(e);
// 2b) the English layer: the translations of the paid lessons leave the page's compressed dictionary (const ILDATA, keyed by the
//     hash of the canonical Arabic text) and are served with the lesson. Only strings of 25+ characters that no longer occur
//     anywhere in the page move, so the English of the free lessons and of the rest of the app is untouched.
const I18N = fs.readFileSync(path.join(ROOT, "src/js/138-x_fly_gate~i18n.js"), "utf8");
const { ilH, ilC } = new Function(I18N.match(/function ilH\(s\)\{[\s\S]*?\n\}/)[0] + "\n" + I18N.match(/function ilC\(s,html\)\{[\s\S]*?\n\}/)[0] + "\nreturn { ilH, ilC };")();   // the page's own hash, not a copy
const IM = out.match(/const ILDATA=\{n:(\d+),z:"([A-Za-z0-9+/=]+)"\}/);
if (!IM) { console.error("legacy split FAILED: the English dictionary (const ILDATA) was not found in the page"); process.exit(1); }
const DICT = JSON.parse(zlib.inflateRawSync(Buffer.from(IM[2], "base64")).toString("utf8"));
const strsOf = (o, a = []) => { if (typeof o === "string") a.push(o); else if (Array.isArray(o)) o.forEach((x) => strsOf(x, a)); else if (o && typeof o === "object") Object.values(o).forEach((x) => strsOf(x, a)); return a; };
const en = {};
for (const h of paidHand) { const m = {};
  for (const s of strsOf(h.f)) for (const c of new Set([ilC(s, false), ilC(s, true), ...s.split(/<[^>]+>/).map((x) => ilC(x, false))]))
    if (c.length >= 25 && /[ء-ي]/.test(c) && !out.includes(c)) { const id = ilH(c); if (DICT.d[id] != null) m[id] = DICT.d[id]; }
  if (Object.keys(m).length) en[h.b + ":" + h.i] = m; }
let enMoved = 0; for (const m of Object.values(en)) for (const id of Object.keys(m)) if (id in DICT.d) { delete DICT.d[id]; enMoved++; }
const kept = new Set(Object.values(DICT.d)), enProbes = [...new Set(Object.values(en).flatMap((m) => Object.values(m)))].filter((s) => s.length > 60 && !kept.has(s)).slice(0, 40);
const dj = JSON.stringify(DICT), dz = zlib.deflateRawSync(Buffer.from(dj, "utf8"), { level: 9 }).toString("base64");
out = out.replace(IM[0], () => `const ILDATA={n:${Buffer.byteLength(dj)},z:"${dz}"}`);
acorn.parse(out, { ecmaVersion: "latest", sourceType: "script" });   // still valid JavaScript
if (c7KeysIn({ hand: paidHand, books, en }).length) { console.error("legacy split FAILED: a Cessna 172 book would reach the paid airliner file"); process.exit(1); }   // nothing written yet
html = html.slice(0, sStart) + out + html.slice(sEnd);
html = html.replace("<head>", '<head>\n<meta name="birjis-legacy" content="split">');
fs.mkdirSync(path.join(ROOT, "build/site-unsplit"), { recursive: true }); fs.writeFileSync(path.join(ROOT, "build/site-unsplit/index.html"), fs.readFileSync(PAGE));   // kept for tests of the monthly model (the Claude copy behaves like this)
fs.writeFileSync(PAGE, html);
// 3) the paid file (bundled into the content function by tools/pages/paid.mjs)
const hand = Object.fromEntries(paidHand.map((h) => [h.b + ":" + h.i, h.f]));
fs.mkdirSync(path.join(ROOT, "build/paid"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "build/paid/legacy.json"), JSON.stringify({ sections: [2, 3], hand, books, en, en_probes: enProbes, probes: paidHand.slice(0, 40).map((h) => (Array.isArray(h.f.intro) ? h.f.intro.find((x) => typeof x === "string" && x.length > 60) : null)).filter(Boolean).map((s) => s.replace(/<[^>]+>/g, "").slice(10, 70)) }));
const bookLessons = Object.values(RT.books).reduce((a, x) => a + x.n - 1, 0);
console.log(`legacy split: ${paidHand.length} hand-written + ${bookLessons} data-book lessons moved to the server (${edits.length} edits), ${enMoved} English translations with them; ${Object.keys(LESSONS_COUNT(RT)).length} books keep lesson 1 free; page ${Math.round(code.length / 1024)} KB → ${Math.round(out.length / 1024)} KB`);
function LESSONS_COUNT(rt) { const o = {}; rt.hand.forEach((h) => (o[h.b] = 1)); Object.keys(rt.books).forEach((k) => (o[k] = 1)); return o; }
