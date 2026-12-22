#!/usr/bin/env node
// Takes the PAID text of the airliner library (274 lessons, sections 2 and 3) and of the airliners' sub-parts (193 detailed parts)
// out of the website's page (dist/site/index.html) and puts it in build/paid/legacy.json, which only the content function serves to
// entitled users. No lesson stays free (config/access.json free_lessons: false; with true the first of every book stays in the page). The Claude copies (dist/aircraft-atlas.html, and dist/app and
// dist/review made from it) are not touched; build/site-unsplit/index.html keeps the page as it was before this step.
//   hand-written lessons: the values of intro / note / quiz / eq / ref become null in the page (found with acorn, matched by title);
//   data books (dlRegisterBook): the deflated lessons array keeps only the free lesson, if any; the full array goes to the paid file.
//   sub-parts (PARTS with a parent): the values of sum / comps / fast / insp become null / [] / [] / [] in the page, in every place that
//     defines them (a subParts() record or an ED .meta record [id, ar, en, ata, sys, parent, loc, sum, comps, fast, insp, extra], a
//     JD_DATA object, a PARTS.<id>.<field>= override). Name, ATA, system, parent and marker stay free. The text served is
//     content/legacy/parts.json (extracted from the running page by tools/pages/legacy_extract.mjs); the page's own literals must give
//     exactly that text, or this step fails (src/js changed: extract again).
//   English: the translations of those lessons and sub-parts leave the page's compressed dictionary (ILDATA) and are served with them;
//     a copy of the same English under an older key that no text of the page looks up leaves too.
// The runtime side is src/js/186f-x_legacy_paid.js (fetches /api/legacy/lesson/... when an entitled user opens a lesson) and
// src/js/186f1-x_legacy_paid~sub-parts.js (fetches /api/legacy/part/<aircraft>/<id> when an entitled user opens a sub-part).
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib"; import { fileURLToPath } from "node:url";
import * as acorn from "acorn"; import { c7KeysIn, isC7Book } from "./legacy_c7.mjs"; import { freeLessons } from "./paid.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), SITE = path.join(ROOT, "dist/site"), PAGE = path.join(SITE, "index.html");
let html = fs.readFileSync(PAGE, "utf8");
if (html.includes('<head>\n<meta name="birjis-legacy" content="split">')) { console.log("legacy split: already done"); process.exit(0); }

// 1) the lessons' text, extracted once from the running page by tools/pages/legacy_extract.mjs (committed; the build has no browser)
const RT = JSON.parse(fs.readFileSync(path.join(ROOT, "content/legacy/lessons.json"), "utf8")); RT.books = {};
// the Cessna 172 books (c7e/c7p) are section 1, never the airliner library: a c7 key here means an older extractor wrote the file
const c7 = c7KeysIn(RT); if (c7.length) { console.error(`legacy split FAILED: content/legacy/lessons.json holds Cessna 172 books (${c7.join(", ")}); run npm run legacy:extract again`); process.exit(1); }
// 1b) the sub-parts' detail, extracted the same way (content/legacy/parts.json); the Cessna's parts (c7_*, section 1) are never in it
const PJ = path.join(ROOT, "content/legacy/parts.json"); if (!fs.existsSync(PJ)) { console.error("legacy split FAILED: content/legacy/parts.json missing; run npm run legacy:extract"); process.exit(1); }
const PT = JSON.parse(fs.readFileSync(PJ, "utf8")).parts || {}, PIDS = new Set(Object.keys(PT));
if (!PIDS.size || [...PIDS].some((id) => /^c7_/.test(id) || PT[id].only === "c172")) { console.error("legacy split FAILED: content/legacy/parts.json is empty or holds a Cessna 172 part; run npm run legacy:extract again"); process.exit(1); }
// 2) find the literals in the page's script and blank the paid values
const sStart = html.lastIndexOf("<script>") + "<script>".length, sEnd = html.indexOf("</script>", sStart), code = html.slice(sStart, sEnd);
const ast = acorn.parse(code, { ecmaVersion: "latest", sourceType: "script", allowHashBang: true });
const str = (n) => (n && n.type === "Literal" && typeof n.value === "string" ? n.value : n && n.type === "TemplateLiteral" && !n.expressions.length ? n.quasis[0].value.cooked : null);
const prop = (o, k) => o.properties.find((p) => p.type === "Property" && !p.computed && ((p.key.type === "Identifier" && p.key.name === k) || (p.key.type === "Literal" && p.key.value === k)));
const byTitle = new Map(RT.hand.map((h) => [h.ar + "|" + h.en, h]));
const edits = [], seen = new Set(), books = {}, FREE_N = freeLessons() ? 1 : 0;   // how many lessons of each book stay in the page
// a literal's value (strings, numbers, booleans, null, arrays and objects of them); anything else -> undefined
const lit = (n) => { if (!n) return undefined; if (n.type === "Literal") return n.value; if (n.type === "TemplateLiteral") return n.expressions.length ? undefined : n.quasis[0].value.cooked;
  if (n.type === "UnaryExpression" && n.operator === "-" && n.argument.type === "Literal" && typeof n.argument.value === "number") return -n.argument.value;
  if (n.type === "ArrayExpression") { const a = n.elements.map(lit); return a.includes(undefined) ? undefined : a; }
  if (n.type === "ObjectExpression") { const o = {}; for (const p of n.properties) { if (p.type !== "Property" || p.computed) return undefined; const v = lit(p.value); if (v === undefined) return undefined; o[p.key.type === "Identifier" ? p.key.name : p.key.value] = v; } return o; }
  return undefined; };
const PF = ["sum", "comps", "fast", "insp"], BLANK = { sum: "null", comps: "[]", fast: "[]", insp: "[]" };
const pdefs = {}, povr = {};   // id -> [{sum, comps, fast, insp}] found in records / objects; id -> {field: value} from PARTS.<id>.<field>= assignments
const memName = (m) => (m.computed ? str(m.property) : m.property.type === "Identifier" ? m.property.name : null);
(function walk(n) {
  if (!n || typeof n.type !== "string") return;
  if (n.type === "ObjectExpression" && prop(n, "ar") && prop(n, "intro")) {
    const h = byTitle.get(str(prop(n, "ar").value) + "|" + str(prop(n, "en")?.value));
    if (h && h.i >= FREE_N && !seen.has(h.b + ":" + h.i)) { seen.add(h.b + ":" + h.i); for (const k of ["intro", "note", "quiz", "eq", "ref"]) { const p = prop(n, k); if (p) edits.push([p.value.start, p.value.end, "null"]); } }
  }
  // a sub-part record: [id, ar, en, ata, sys, parent, loc, sum, comps, fast, insp(, extra)] (subParts() and the ED .meta arrays)
  if (n.type === "ArrayExpression" && (n.elements.length === 11 || n.elements.length === 12) && PIDS.has(str(n.elements[0])) && str(n.elements[5]) != null
    && typeof str(n.elements[7]) === "string" && [8, 9, 10].every((k) => n.elements[k]?.type === "ArrayExpression")) {
    const id = str(n.elements[0]); (pdefs[id] = pdefs[id] || []).push({ sum: str(n.elements[7]), comps: lit(n.elements[8]), fast: lit(n.elements[9]), insp: lit(n.elements[10]) });
    PF.forEach((f, k) => edits.push([n.elements[7 + k].start, n.elements[7 + k].end, BLANK[f]]));
  }
  // a sub-part object (JD_DATA, generated by tools/jd_gen.py): {id, ar, en, ata, sys, parent, loc, sum, comps, fast, insp, mat, only}
  if (n.type === "ObjectExpression" && prop(n, "id") && PIDS.has(str(prop(n, "id").value)) && prop(n, "sum") && prop(n, "parent")) {
    const id = str(prop(n, "id").value), v = {}; for (const f of PF) { const p = prop(n, f); if (p) { v[f] = lit(p.value); edits.push([p.value.start, p.value.end, BLANK[f]]); } }
    (pdefs[id] = pdefs[id] || []).push(v);
  }
  // an override of a sub-part's field: PARTS.<id>.<field> = <literal> (or PARTS["<id>"].<field>)
  if (n.type === "AssignmentExpression" && n.operator === "=" && n.left.type === "MemberExpression" && PF.includes(memName(n.left)) && n.left.object.type === "MemberExpression"
    && n.left.object.object.type === "Identifier" && n.left.object.object.name === "PARTS" && PIDS.has(memName(n.left.object))) {
    const id = memName(n.left.object), f = memName(n.left); (povr[id] = povr[id] || {})[f] = lit(n.right); edits.push([n.right.start, n.right.end, BLANK[f]]);
  }
  if (n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "dlRegisterBook" && n.arguments[0]?.type === "ObjectExpression") {
    const o = n.arguments[0], id = str(prop(o, "id")?.value), rt = RT.books[id];
    if (id && rt && !isC7Book(id)) { const free = JSON.stringify(rt.arr.slice(0, FREE_N)), z = zlib.deflateRawSync(Buffer.from(free, "utf8"), { level: 9 }).toString("base64");
      const pz = prop(o, "z"), pn = prop(o, "zn"), pr = prop(o, "raw");
      if (pz) edits.push([pz.value.start, pz.value.end, JSON.stringify(z)]); if (pn) edits.push([pn.value.start, pn.value.end, String(Buffer.byteLength(free))]); if (pr) edits.push([pr.value.start, pr.value.end, JSON.stringify(free)]);
      books[id] = JSON.stringify(rt.arr); }
  }
  for (const k in n) { const v = n[k]; if (k === "parent") continue; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object" && typeof v.type === "string") walk(v); }
})(ast);
const paidHand = RT.hand.filter((h) => h.i >= FREE_N), missing = paidHand.filter((h) => !seen.has(h.b + ":" + h.i));
const missingBooks = Object.keys(RT.books).filter((k) => !books[k]);
if (missing.length || missingBooks.length) { console.error(`legacy split FAILED: ${missing.length} hand-written lessons not found as literals (${missing.slice(0, 5).map((h) => h.b + ":" + h.i).join(", ")}), books not found: ${missingBooks.join(", ")}`); process.exit(1); }
// every sub-part of content/legacy/parts.json is defined in the page, and what the page builds is that text: the override if there is
// one, else one of its definitions (all of them are blanked)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const pbad = [...PIDS].filter((id) => !pdefs[id] || !PF.every((f) => (povr[id] && f in povr[id] ? same(povr[id][f], PT[id][f]) : pdefs[id].some((d) => same(d[f], PT[id][f])))));
if (pbad.length) { console.error(`legacy split FAILED: ${pbad.length} sub-parts are not defined in the page as content/legacy/parts.json says (${pbad.slice(0, 5).join(", ")}); the sub-part text in src/js changed: run npm run legacy:extract`); process.exit(1); }
edits.sort((a, c) => c[0] - a[0]); for (let k = 1; k < edits.length; k++) if (edits[k][1] > edits[k - 1][0]) { console.error("legacy split FAILED: overlapping edits at " + edits[k][0]); process.exit(1); }
let out = code; for (const [s, e, r] of edits) out = out.slice(0, s) + r + out.slice(e);
const pleft = [...PIDS].filter((id) => out.includes(PT[id].sum));
if (pleft.length) { console.error(`legacy split FAILED: the detail of ${pleft.length} sub-parts is still in the page (${pleft.slice(0, 5).join(", ")})`); process.exit(1); }
// 2b) the English layer: the translations of the paid lessons leave the page's compressed dictionary (const ILDATA, keyed by the
//     hash of the canonical Arabic text) and are served with the lesson: every entry keyed by a piece of the paid text (the whole
//     strings and every piece the page's translation layer cuts them into), unless free text of the page can ask for the same key or
//     the Arabic piece occurs in the page with a short English (it stays), so the English of the free lessons and of the rest of the app
//     is untouched and no key a paid text asks for is lost.
const I18N = fs.readFileSync(path.join(ROOT, "src/js/138-x_fly_gate~i18n.js"), "utf8");
const { ilH, ilC } = new Function(I18N.match(/function ilH\(s\)\{[\s\S]*?\n\}/)[0] + "\n" + I18N.match(/function ilC\(s,html\)\{[\s\S]*?\n\}/)[0] + "\nreturn { ilH, ilC };")();   // the page's own hash, not a copy
const IM = out.match(/const ILDATA=\{n:(\d+),z:"([A-Za-z0-9+/=]+)"\}/);
if (!IM) { console.error("legacy split FAILED: the English dictionary (const ILDATA) was not found in the page"); process.exit(1); }
const DICT = JSON.parse(zlib.inflateRawSync(Buffer.from(IM[2], "base64")).toString("utf8"));
const strsOf = (o, a = []) => { if (typeof o === "string") a.push(o); else if (Array.isArray(o)) o.forEach((x) => strsOf(x, a)); else if (o && typeof o === "object") Object.values(o).forEach((x) => strsOf(x, a)); return a; };
// The keys the page can look up for a text: the text whole (as plain text and as HTML: ilMixed() asks for an inline run with its tags),
// the parts between tags, and every piece ilTrans() cuts them into (sentences, the IL_LV separators, trailing punctuation, a leading
// separator, a trailing "·", "number + word", bidi marks removed). The free text's keys (live) are exactly these and never move. A paid
// text gives more: also its text without the tags and the pieces around Latin runs and parenthesised groups (the dictionary's extractor
// wrote those as entries of their own, some holding the whole paid sentence's English), so all of them move with its lesson / sub-part.
const AR = /[ء-ي]/, LV = [/( · | — | \| |\n)/, /( \/ | – | - | \+ | ← | → )/, /(، |, |؛ )/, /(: )/];
const LATIN = [/\([^)]*\)/g, /[A-Za-z][A-Za-z0-9 _.,'’\-\/=+*^()]*[A-Za-z0-9)]/g, /[()]/g];
const breakdown = (c, add, d, paid) => { if (!c || !AR.test(c) || !add(c, d) || d > 4) return;
  for (const x of c.split(/(?<=[.!?؟])\s+/)) if (x !== c) breakdown(x, add, d + 1, paid);
  for (const L of LV) { const p = c.split(L); if (p.length >= 3) p.forEach((x, i) => { if (!(i % 2)) breakdown(x.trim(), add, d + 1, paid); }); }
  let m = /^(.*?)([:؟?!.…،؛]+)$/.exec(c); if (m && m[1]) breakdown(m[1], add, d + 1, paid);
  m = /^([،؛,;·•]\s*)([\s\S]+)$/.exec(c); if (m) breakdown(m[2], add, d + 1, paid);
  m = /^([\s\S]+?)(\s*[·•]\s*)$/.exec(c); if (m) breakdown(m[1], add, d + 1, paid);
  m = /^(\d[\d.,]*)\s+([^\d].*)$/.exec(c); if (m) breakdown(m[2], add, d + 1, paid);
  const nb = c.replace(/[\u2066-\u2069\u200e\u200f\u202a-\u202e]/g, ""); if (nb !== c) breakdown(ilC(nb), add, d + 1, paid);
  if (paid) for (const R of LATIN) { const p = c.split(R); if (p.length > 1) for (const x of p) { const t = ilC(x); if (t && t !== c) breakdown(t, add, d + 1, paid); } } };
const textKeys = (s, add, paid) => { if (typeof s === "string" && AR.test(s)) for (const part of new Set([s, ...s.split(/<[^>]+>/), ...(paid ? [s.replace(/<[^>]+>/g, " ")] : [])])) for (const h of [false, true]) breakdown(ilC(part, h), add, 0, paid); };
// 2b') the keys free text can ask for: any Arabic text the split page holds (script literals and template pieces, the markup's text and
//      attributes), broken down as above. Computed before anything moves.
const live = new Set();
const liveAdd = (c, d) => { const k = ilH(c); if (live.has(k) && d > 0) return false; live.add(k); return true; };
(function walkL(n) { if (!n || typeof n.type !== "string") return; if (n.type === "Literal") textKeys(n.value, liveAdd); else if (n.type === "TemplateElement") textKeys(n.value.cooked, liveAdd);
  for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walkL); else if (v && typeof v === "object" && typeof v.type === "string") walkL(v); } })(acorn.parse(out, { ecmaVersion: "latest", sourceType: "script" }));
{ const rest = html.slice(0, sStart) + html.slice(sEnd); for (const m of rest.matchAll(/>([^<>]+)</g)) textKeys(m[1], liveAdd); for (const m of rest.matchAll(/="([^"]*)"|'([^'\n]*)'/g)) textKeys(m[1] ?? m[2], liveAdd); }
// a dictionary entry moves with a paid lesson / sub-part when its key is the hash of a piece of that paid text and no free text asks for
// that key. A short piece whose Arabic also occurs in the split page («نصف», «مانع تسرب», inside longer free text) keeps its English in
// the page instead (inPage): the paid text still asks for that key, so it is a current key, never an older copy for step 2c. Its English
// is under 40 characters (a word, not paid prose); a 40+ character value always moves (tests/security_test.mjs: no such piece in the page).
const inPage = new Set();
const paidKeys = (strs) => { const m = {}, seen = new Set();
  for (const s of strs) textKeys(s, (c, d) => { const k = ilH(c); if (seen.has(k) && d > 0) return false; seen.add(k);
    const v = DICT.d[k]; if (v != null && !live.has(k)) { if (!out.includes(c) || v.length >= 40) m[k] = v; else inPage.add(k); } return true; }, true);
  return m; };
const en = {};
for (const h of paidHand) { const m = paidKeys(strsOf(h.f)); if (Object.keys(m).length) en[h.b + ":" + h.i] = m; }
// the sub-parts' English: their summary, the Arabic of each component, each fastener note and inspection point
const pen = {};
for (const id of PIDS) { const P = PT[id], m = paidKeys([P.sum, ...P.comps.flat(), ...P.fast.map((x) => x[1]), ...P.insp]); if (Object.keys(m).length) pen[id] = m; }
let enMoved = 0, penMoved = 0; for (const m of Object.values(en)) for (const id of Object.keys(m)) if (id in DICT.d) { delete DICT.d[id]; enMoved++; }
for (const m of Object.values(pen)) for (const k of Object.keys(m)) if (k in DICT.d) { delete DICT.d[k]; penMoved++; }
// 2c) the same English can also sit under an older key of the dictionary: the hash of an earlier wording of the Arabic, which no text
//     of the page looks up any more (not live, and no paid text asks for it: not inPage). Those copies leave too. A short moved value
//     («Half», «Seal») is often also the English of a current key; that key stays (until 2026-12-06 step 2c took 16 of them, and
//     subscribers lost 28 English texts: quiz answers, fastener notes, inspection points).
const movedVals = new Set([...Object.values(en), ...Object.values(pen)].flatMap((m) => Object.values(m)));
let staleMoved = 0; for (const k of Object.keys(DICT.d)) if (movedVals.has(DICT.d[k]) && !live.has(k) && !inPage.has(k)) { delete DICT.d[k]; staleMoved++; }
// what the page may still say in English: a moved value that remains under a key the page still needs (free text that reads the same,
// or a short paid piece whose Arabic occurs in the page); all under 40 characters
const freeVals = new Set(Object.values(DICT.d).filter((v) => movedVals.has(v)));
// leak probes for tests/security_test.mjs: every moved translation longer than 40 characters (not a sample)
const enProbes = [...new Set(Object.values(en).flatMap((m) => Object.values(m)))].filter((s) => s.length > 40 && !freeVals.has(s));
const penProbes = [...new Set(Object.values(pen).flatMap((m) => Object.values(m)))].filter((s) => s.length > 40 && !freeVals.has(s));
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
// parts: {id: {sum, comps, fast, insp, only}} (only: the aircraft that show it, null = every airliner; the section is the aircraft's)
const parts = Object.fromEntries([...PIDS].sort().map((id) => [id, { sum: PT[id].sum, comps: PT[id].comps, fast: PT[id].fast, insp: PT[id].insp, only: PT[id].only || null }]));
fs.writeFileSync(path.join(ROOT, "build/paid/legacy.json"), JSON.stringify({ sections: [2, 3], hand, books, en, en_probes: enProbes, probes: paidHand.slice(0, 40).map((h) => (Array.isArray(h.f.intro) ? h.f.intro.find((x) => typeof x === "string" && x.length > 60) : null)).filter(Boolean).map((s) => s.replace(/<[^>]+>/g, "").slice(10, 70)),
  parts, parts_en: pen, parts_en_probes: penProbes, free_en: [...freeVals],
  // leak probes for tests/security_test.mjs: a stretch of every summary, and every other line of 30+ characters that no longer occurs in the page
  parts_probes: [...new Set([...Object.values(parts).map((p) => p.sum).filter((s) => s.length > 50).map((s) => s.slice(5, 65)),
    ...Object.values(parts).flatMap((p) => [...p.comps.map((x) => x[1]), ...p.fast.map((x) => x[1]), ...p.insp]).filter((s) => s.length >= 30 && !out.includes(s))])] }));
const bookLessons = Object.values(RT.books).reduce((a, x) => a + x.n - FREE_N, 0);
console.log(`legacy split: ${paidHand.length} hand-written + ${bookLessons} data-book lessons and ${PIDS.size} sub-parts moved to the server (${edits.length} edits), ${enMoved} + ${penMoved} English translations with them (+ ${staleMoved} older dictionary copies of them removed${freeVals.size ? `, ${freeVals.size} short ones kept under keys the page still asks for` : ""}); ${Object.keys(LESSONS_COUNT(RT)).length} books, ${FREE_N ? "lesson 1 of each free" : "no free lesson"}; page ${Math.round(code.length / 1024)} KB → ${Math.round(out.length / 1024)} KB`);
function LESSONS_COUNT(rt) { const o = {}; rt.hand.forEach((h) => (o[h.b] = 1)); Object.keys(rt.books).forEach((k) => (o[k] = 1)); return o; }
