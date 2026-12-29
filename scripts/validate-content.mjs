#!/usr/bin/env node
// npm run validate:content — checks everything under content/ against the schemas and the rules of docs/BRIEF.md:
// every lesson and part of the catalogs (the 100 + 100 + 100 of BRIEF.md verbatim, then the rows released from docs/C172-EXPANSION-*.md), unique ids,
// every source / fact / glossary term / part / cockpit hotspot / lesson reference resolves, no free number with a unit
// (numbers come from content/facts/c172s.json as {{fact:key}}), at least one U.S.-government source per lesson,
// 500–1000 words of body, the disclaimer, no Cessna part numbers; the cockpit modes' paid texts (content/c172/cockpit-modes.json);
// and the legacy app's generated Cessna files are fresh (c172_gen --check).
// Last line: "engineer=N pilot=N parts=N en_missing=M/T errors=E" (M of the T Arabic texts have no English yet).
// English (*_en, CLAUDE.md «قواعد المحتوى والأرقام»): every Arabic text of a lesson, a part card, a cockpit hotspot and the cockpit modes has
// its English sibling (summary_ar -> summary_en, text -> text_en); a missing one is a warning counted in en_missing=N, an inconsistent one is
// an error (array length, {{fact:}} tokens, Arabic letters, a number the Arabic does not have, a placeholder).
// flags: --partial (missing lessons/parts are not errors: for work in progress), --only=E001,P030 (only these files), --warn (print warnings),
// --en-required or EN_REQUIRED=1 (a missing English text is an error)
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import Ajv from "ajv";
import { BLOCKS } from "../site/v2/render.mjs"; import { SCENES } from "../site/v2/motion/scenes/index.js";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}`));
const PARTIAL = !!arg("partial"), ONLY = (arg("only")?.split("=")[1] || "").split(",").filter(Boolean), WARN = !!arg("warn");
const EN_REQUIRED = !!arg("en-required") || process.env.EN_REQUIRED === "1";
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const errors = [], warnings = []; const err = (w, m) => errors.push(`${w}: ${m}`), warn = (w, m) => warnings.push(`${w}: ${m}`);
const ajv = new Ajv({ allErrors: true, strict: false });
const schema = (n) => ajv.compile(rd(`content/schemas/${n}.schema.json`));
const check = (validate, data, where) => { if (!validate(data)) for (const e of validate.errors.slice(0, 8)) err(where, `schema ${e.instancePath || "/"} ${e.message}${e.params?.allowedValue !== undefined ? " " + JSON.stringify(e.params.allowedValue) : ""}`); };

// ---- base files
try { execFileSync("python3", [path.join(ROOT, "tools/content/catalog_from_brief.py"), "--check"], { stdio: "pipe" }); }
catch (e) { err("content/catalog", "the catalogs differ from the appendices of docs/BRIEF.md (" + String(e.stdout || e.message).trim() + ")"); }
// the legacy app's generated Cessna files (src/js/*.gen.js) are built from facts, sources, the catalogs, the part cards' function_ar /
// camera / explode, model.js and render.mjs: after such an edit (fill_part_geometry, a fact-check fix) regenerate them, or check.sh fails
try { execFileSync(process.execPath, [path.join(ROOT, "tools/legacy/c172_gen.mjs"), "--check"], { stdio: "pipe" }); }
catch (e) { err("src/js/*.gen.js", "the Cessna files of the legacy app are out of date: run node tools/legacy/c172_gen.mjs (" + String(e.stderr || e.stdout || e.message).trim().split("\n").slice(-1)[0] + ")"); }
const CAT = { engineer: rd("content/catalog/engineer.json"), pilot: rd("content/catalog/pilot.json") }, PCAT = rd("content/catalog/parts.json").parts;
let FACTS = rd("content/facts/c172s.json"); const SOURCES = rd("content/sources.json"), SECTIONS = rd("content/sections.json");
let GLOSS = rd("content/glossary.json");
const gd = path.join(ROOT, "content/glossary.d");
if (fs.existsSync(gd)) for (const f of fs.readdirSync(gd).filter((f) => f.endsWith(".json")).sort()) {
  const add = rd(`content/glossary.d/${f}`); check(schema("glossary"), add, `glossary.d/${f}`);
  for (const t of add) { const old = GLOSS.find((g) => g.id === t.id); if (old && old.ar !== t.ar) err(`glossary.d/${f}`, `term ${t.id} redefined (${old.ar} ≠ ${t.ar})`); if (!old) GLOSS = [...GLOSS, t]; }
}
// facts proposed by lesson/part authors: content/facts.d/<ID>.json, needs_review only, never redefining a key
const fd = path.join(ROOT, "content/facts.d");
if (fs.existsSync(fd)) for (const f of fs.readdirSync(fd).filter((f) => f.endsWith(".json")).sort()) {
  const add = rd(`content/facts.d/${f}`); check(schema("facts"), add, `facts.d/${f}`);
  for (const x of add) { const old = FACTS.find((y) => y.key === x.key); if (old) { if (JSON.stringify(old.value) !== JSON.stringify(x.value) || old.unit !== x.unit) err(`facts.d/${f}`, `fact ${x.key} redefined`); continue; }
    if (x.status !== "needs_review") err(`facts.d/${f}`, `${x.key}: a proposed fact must be needs_review`); FACTS = [...FACTS, x]; }
}
check(schema("facts"), FACTS, "facts/c172s.json"); check(schema("sources"), SOURCES, "sources.json"); check(schema("glossary"), rd("content/glossary.json"), "glossary.json"); check(schema("sections"), SECTIONS, "sections.json");
const uniq = (arr, what) => { const s = new Set(); for (const x of arr) { if (s.has(x)) err(what, `duplicate id ${x}`); s.add(x); } return s; };
const FK = new Map(FACTS.map((f) => [f.key, f])), SID = new Map(SOURCES.map((s) => [s.id, s])), GID = uniq(GLOSS.map((g) => g.id), "glossary"), PID = new Set(PCAT.map((p) => p.id));
 uniq(SOURCES.map((s) => s.id), "sources");
for (const f of FACTS) if (!SID.has(f.source_id)) err("facts", `${f.key}: unknown source ${f.source_id}`);
// a value we work out (calc: a sum over the keys of other facts) is verified only as long as the sum, done again here, gives it to its last printed
// decimal, and every number that goes into it is itself verified; a quantity chosen for an example (example: true) is no printed number, and its note says so
const sumKeys = (c) => String(c).match(/[a-z][a-z0-9_]*(?:\.[a-z0-9_]+)+/g) || [], ring = (k, on = []) => on.includes(k) || sumKeys(FK.get(k)?.calc || "").some((q) => ring(q, [...on, k]));   // a sum that comes back to itself
for (const f of FACTS) { if (f.example && !/للمثال/.test(f.note)) err("facts", `${f.key}: the note of a chosen example must say «للمثال»`);
  if (!f.calc) { if (f.status === "verified" && /^(محسوب|حساب)/.test(f.note)) err("facts", `${f.key}: a calculated fact carries its sum (calc)`); continue; }
  if (typeof f.calc !== "string") continue;   // the schema has named it
  if (ring(f.key)) { err("facts", `${f.key}: its sum comes back to itself: every calculated fact starts from printed numbers`); continue; }
  if (f.status !== "verified" || !String(f.note || "").startsWith("محسوب")) err("facts", `${f.key}: a calculated fact is verified and its note starts with «محسوب»`);
  const bad = []; let keys = 0, r = NaN; const sum = f.calc.replace(/[a-z][a-z0-9_]*(?:\.[a-z0-9_]+)+/g, (k) => { keys++; const g = FK.get(k), v = g && g.status === "verified" && k !== f.key && String(g.value).trim() ? Number(g.value) : NaN; if (!Number.isFinite(v)) bad.push(k); return `(${v})`; });
  if (bad.length || !keys || !/^[\d.+*/() -]+$/.test(sum)) { err("facts", `${f.key}: its sum uses ${bad.join(", ") || (keys ? "something else than numbers and facts" : "no fact")}: only verified numbers go into a calculated fact`); continue; }
  try { r = Function(`"use strict";return (${sum});`)(); } catch (e) { err("facts", `${f.key}: its sum cannot be read: ${f.calc}`); continue; }
  const dec = (String(f.value).split(".")[1] || "").length; if (!(Math.abs(r - Number(f.value)) <= 0.5 * 10 ** -dec + 1e-9)) err("facts", `${f.key}: ${f.calc} = ${r}, not ${f.value}`); }   // a value that ends in .0 is written as text ("44.0"), or its last decimal is lost
const pricing = rd("config/pricing.json");
for (const s of SECTIONS) { const p = pricing.sections?.[String(s.id)]; if (!p || ![10, 15, 20].includes(p.price_usd)) err("config/pricing.json", `section ${s.id}: price missing`); }
if (pricing.sections?.["1"]?.price_usd !== 10 || pricing.sections?.["2"]?.price_usd !== 15 || pricing.sections?.["3"]?.price_usd !== 20) err("config/pricing.json", "USD prices must be 10 / 15 / 20");
const DIAG = new Set(rd("content/diagrams.json").map((d) => d.id));
// cockpit hotspot ids: content/c172/cockpit.json when it exists, else the ids named in appendix D of the brief
let CK = new Set(); const ckFile = path.join(ROOT, "content/c172/cockpit.json");
if (fs.existsSync(ckFile)) { const ck = rd("content/c172/cockpit.json"); check(schema("cockpit"), ck, "c172/cockpit.json"); CK = uniq(ck.hotspots.map((h) => h.id), "cockpit"); for (const h of ck.hotspots) h.sources.forEach((s) => SID.has(s.id) || err("cockpit", `${h.id}: unknown source ${s.id}`)); }
else { const d = fs.readFileSync(path.join(ROOT, "docs/BRIEF.md"), "utf8").match(/<appendix_D_cockpit>([\s\S]*?)<\/appendix_D_cockpit>/)[1]; CK = new Set(d.match(/\b[a-z][a-z0-9]*(?:_[a-z0-9]+)*\b/g)); warn("cockpit", "content/c172/cockpit.json missing: hotspot ids checked against appendix D"); }
let NODES = null; const nodesFile = path.join(ROOT, "content/c172/model-nodes.json");
if (fs.existsSync(nodesFile)) NODES = new Set(rd("content/c172/model-nodes.json").nodes); else warn("parts", "content/c172/model-nodes.json missing (made by npm run check:3d): mesh_nodes not checked against the model");

// ---- text rules
const TITLES = [...CAT.engineer, ...CAT.pilot].flatMap((l) => [l.title_ar, l.title_en]).sort((a, b) => b.length - a.length);
const UNIT = String.raw`(?:KIAS|KCAS|KTAS|kts?|knots?|mph|psi|PSI|gal(?:lons?)?|qts?|quarts?|lbs?|pounds?|RPM|rpm|°\s?[FC]|°|V\b|volts?|A\b|amps?|amperes?|BHP|hp|HP|inHg|in\b|inch(?:es)?|ft|feet|MHz|kHz|GHz|g\b|%|NM|nm\b|km|cm|mm|m\b|cu ?in|sq ?ft|hr|hours?|min\b|minutes?|sec\b|seconds?|عقدة|عقد\b|رطلاً|رطل|أرطال|باوند|غالوناً|غالون|غالونات|جالون|كوارت|قدماً|قدم|أقدام|فولت|أمبير|درجة|درجات|ميلاً|ميل|أميال|متراً|متر|أمتار|سم\b|ملم|كيلومتر|ثانية|ثوانٍ|ثوان|دقيقة|دقائق|ساعة|ساعات|حصاناً|حصان|دورة|إنش|بوصة|بوصات|بالمئة|في المئة|٪|ميغاهرتز|كيلوهرتز|ضعف الجاذبية)`;
const NUMUNIT = new RegExp(String.raw`(?<![\w.\-/])[-+±]?\d[\d,٬]*(?:[.,٫]\d+)?(?:\s?[–\-]\s?\d[\d,]*(?:[.,]\d+)?)?\s?(?:${UNIT})`, "u");
// the English texts (*_en) take the same rule, without the bare "in" («step 2 in the checklist» is not inches; "inch", "inHg" still count)
const NUMUNIT_EN = new RegExp(NUMUNIT.source.replace(String.raw`|in\b|`, "|"), "u");
const ALLOW = [/فحص(?:ي)?\s(?:ال)?100\s?ساعة/g, /100[\-\s]hour/gi, /\bATA\s?\d{2}(?:[\-–]\d{2})?/g, /\b(?:Part|Form|FAR|CFR|AC|SI|SL|Chapter|Section|ch|الفصل|الفقرة|القسم)\s?[\d.\-A-Z]+/g, /\b[EP]\d{3}\b/g, /§\s?[\d.]+/g, /\b\d+(?:\.\d+)+\b/g,
  /(?:سيسنا|Cessna|طرازات|طراز|الطرازات|الطراز)\s+(?:سيسنا\s+)?1\d\d[A-Z]{0,2}(?:\s*(?:،|,|و|and)\s*1\d\d[A-Z]{0,2})*(?![\d.])/g];   // Cessna model names («طرازات 150 و172 و175»)
const plain = (s) => { let t = s.replace(/\{\{fact:[^}]+\}\}/g, " FACT ").replace(/\{\{v:[^}]+\}\}/g, " VALUE "); for (const T of TITLES) t = t.split(T).join(" TITLE "); for (const r of ALLOW) t = t.replace(r, " OK "); return t; };
const PN = /\bP\/N\b|\b\d{7}-\d{1,3}\b|\b0\d{6}\b/;
function texts(o, out = [], key = "") {
  if (typeof o === "string") { if (!/^(id|track|module|status|updated|type|tone|diagram|panel|mode|level|reviewed_by|loc|scene|kind)$/.test(key)) out.push([key, o]); }
  else if (Array.isArray(o)) o.forEach((x) => texts(x, out, key)); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) if (!/^(title_ar|title_en|name_ar|name_en|sources|facts_used|key_terms|parts|cockpit|hotspots|related|lessons|mesh_nodes|ata|acs|camera|explode|id)$/.test(k)) texts(v, out, k);
  return out;
}
const words = (s) => s.replace(/\{\{fact:[^}]+\}\}/g, "X").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
// opts.values: the rows of data/c172s-training-values.json by id; with it a {{v:id}} / {{v:id[i]}} token naming one of them is allowed
// (only the cockpit modes' MFD checklists, mfd_checklists, whose numbers are the simulator's: sim/checklists.js resolves them)
function common(doc, where, opts = {}) {
  const used = new Set(), VAL = opts.values || null;
  const vOk = (tok) => { const m = /^\{\{v:([A-Za-z0-9_.]+)(?:\[(\d+)\])?\}\}$/.exec(tok); if (!m || !VAL || !VAL.has(m[1])) return false; const v = VAL.get(m[1]).value; return m[2] == null || (Array.isArray(v) && v[+m[2]] !== undefined); };
  for (const [k, t] of texts(doc)) {
    for (const m of t.matchAll(/\{\{fact:([^}]+)\}\}/g)) { used.add(m[1]); if (!FK.has(m[1])) err(where, `unknown fact {{fact:${m[1]}}}`); }
    for (const m of t.matchAll(/\{\{(?!fact:)[^}]*\}\}/g)) if (!vOk(m[0])) err(where, `unknown token ${m[0]}`);
    const p = plain(t), m = p.match(k.endsWith("_en") ? NUMUNIT_EN : NUMUNIT); if (m) err(where, `free number with a unit in ${k}: «${m[0].trim()}» (use {{fact:key}})`);
    if (PN.test(t)) err(where, `looks like a part number in ${k}`);
    if (/<\s*\/?\s*[a-z][^>]*>/i.test(t)) err(where, `HTML markup in ${k} (content is plain text)`);
  }
  for (const k of doc.facts_used || []) if (!FK.has(k)) err(where, `facts_used: unknown fact ${k}`);
  for (const k of used) if (!(doc.facts_used || []).includes(k)) err(where, `fact ${k} used but not listed in facts_used`);
  for (const s of doc.sources || []) if (!SID.has(s.id)) err(where, `unknown source ${s.id}`);
  return used;
}
// a needs_review claim is shown to the student as written (the cockpit card's «قيد التحقق:» chip, the review list of a lesson or a part):
// it names what is being checked, never the number under review (AMENDMENTS B1): no value of a fact that is not verified (each part of a
// value such as "GDU 1054 / 1054B" with a digit and 3+ characters, unless a verified fact has that same part: 121.5 is verified in
// elt.freqs_im; a value ending a sentence, «… هي 1E10.», counts too), no number with a unit, no year. A fact's value is an error
// everywhere (the cockpit, the lessons, the part cards). A number with a unit or a year is an error for content/c172/cockpit.json and a
// warning (--warn) for the lessons and part cards, where such a year is mostly an edition or a designation («IM 2004», «2024-T3»).
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), valParts = (f) => String(f.value).split(/\s*\/\s*|\s*–\s*/).map((x) => x.trim()).filter((x) => x.length >= 3 && /\d/.test(x));
const VERPARTS = new Set(FACTS.filter((f) => f.status === "verified").flatMap(valParts));
const NVRE = FACTS.filter((f) => f.status !== "verified").map((f) => [f.key, valParts(f).filter((x) => !VERPARTS.has(x))])
  .filter(([, p]) => p.length).map(([k, p]) => [k, new RegExp(p.map((x) => `(?<![\\w]|\\d\\.)${reEsc(x)}(?![\\w]|\\.\\d)`).join("|"))]);
function claimRules(doc, where, report, reportVal = report) {
  for (const n of doc.needs_review || []) { const t = String(n.claim_ar || ""), p = plain(t), q = `«${t.slice(0, 70)}»`;
    const u = p.match(NUMUNIT); if (u) report(where, `needs_review claim shows a number with a unit «${u[0].trim()}»: name what is checked, not the value ${q}`);
    const y = p.match(/(?<!\d)(?:1[89]|20)\d\d(?!\d)/); if (y) report(where, `needs_review claim shows a year (${y[0]}) that no verified fact gives ${q}`);
    for (const [k, re] of NVRE) if (re.test(p)) reportVal(where, `needs_review claim shows the value of ${k}, a fact that is not verified ${q}`); }
}
if (fs.existsSync(ckFile) && !ONLY.length) for (const h of rd("content/c172/cockpit.json").hotspots) claimRules(h, `c172/cockpit.json ${h.id}`, err);

// ---- English siblings: for every Arabic text X (a string, or a list of strings, with Arabic letters; needs_review, reviewed_by, note and
// sources stay Arabic) the English is X with its trailing _ar replaced by _en, or X + "_en" (heading -> heading_en, items -> items_en);
// title_ar / name_ar are not compared: their English (title_en, name_en) is the catalog's, required by the schemas and checked above.
// Missing: a warning (an error with --en-required). Present: the same list length, the same {{fact:key}} tokens, no Arabic letter, every
// number in it also in the Arabic (outside the tokens), no TODO / ??? placeholder, and no token of a fact whose value or unit is Arabic words
// (esp.introduced «2019 أو 2020») unless the fact gives their English (value_en / unit_en, which render.mjs shows in English).
const AR_RE = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/, EN_SKIP = new Set(["needs_review", "reviewed_by", "note", "sources", "_comment", "title_ar", "name_ar"]);
const enKey = (k) => (k.endsWith("_ar") ? k.slice(0, -3) + "_en" : k + "_en");
const enToks = (s) => (s.match(/\{\{[^}]+\}\}/g) || []).sort().join("|");
const enNums = (s) => (s.replace(/\{\{[^}]+\}\}/g, "").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).match(/\d+(?:[.,]\d+)?/g) || []);
let enMissing = 0, enFields = 0;
const arFact = (f) => !!f && ((AR_RE.test(String(f.value)) && f.value_en == null) || (AR_RE.test(String(f.unit || "")) && f.unit_en == null));
for (const f of FACTS) for (const k of ["value_en", "unit_en"]) if (f[k] != null && AR_RE.test(String(f[k]))) err("facts", `${f.key}: ${k} has Arabic letters`);
function enParity(doc, where, { err: E = err, warn: W = warn, required = EN_REQUIRED, count = true, facts = FK } = {}) {
  const missing = []; let fields = 0; const err = E;
  const one = (p, ar, en) => { fields++;
    if (typeof en !== "string" || !en.trim()) return missing.push(p);
    if (AR_RE.test(en)) err(where, `English with Arabic letters at ${p}: «${en.slice(0, 60)}»`);
    for (const m of en.matchAll(/\{\{fact:([^}]+)\}\}/g)) if (arFact(facts.get(m[1]))) err(where, `English at ${p} cites {{fact:${m[1]}}}, whose value is Arabic words («${String(facts.get(m[1]).value).slice(0, 30)}»): give the fact value_en / unit_en`);
    if (enToks(ar) !== enToks(en)) err(where, `English fact tokens differ at ${p}: ar[${enToks(ar)}] en[${enToks(en)}]`);
    const arN = new Set(enNums(ar)); for (const n of enNums(en)) if (!arN.has(n)) err(where, `English number ${n} at ${p} is not in the Arabic`);
    if (/TODO|\?\?\?/.test(en)) err(where, `English placeholder left at ${p}`); };
  const walk = (o, p) => {
    if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${p}[${i}]`));
    if (!o || typeof o !== "object") return;
    for (const [k, v] of Object.entries(o)) { if (EN_SKIP.has(k) || k.endsWith("_en")) continue; const ek = enKey(k), e = o[ek];
      if (typeof v === "string" && AR_RE.test(v)) one(`${p}.${ek}`, v, e);
      else if (Array.isArray(v) && v.length && v.every((x) => typeof x === "string") && v.some((x) => AR_RE.test(x))) {
        if (e === undefined) { fields += v.length; missing.push(...v.map((_, i) => `${p}.${ek}[${i}]`)); }
        else if (!Array.isArray(e) || e.length !== v.length) err(where, `English list ${p}.${ek} has ${Array.isArray(e) ? e.length : "no"} items, the Arabic ${v.length}`);
        else v.forEach((s, i) => one(`${p}.${ek}[${i}]`, s, e[i])); }
      else if (v && typeof v === "object") walk(v, `${p}.${k}`); } };
  walk(doc, "$");
  if (count) { enFields += fields; enMissing += missing.length; } if (!missing.length) return;
  (required ? E : W)(where, `${missing.length} texts without English (${missing.slice(0, 3).join(", ")}${missing.length > 3 ? ", …" : ""})`);
}
// negative controls, on every run: planted English errors must each be reported, and a missing English is an error only when required
{ const got = [], E = (w, m) => got.push(m), W = (w, m) => got.push("WARN " + m);
  enParity({ summary_ar: "المحرك {{fact:a}} يعمل 4 مرات", summary_en: "The engine {{fact:b}} runs 5 times TODO", text: "نص", text_en: "نص عربي",
    items: ["أولاً", "ثانياً"], items_en: ["First"] }, "self-test", { err: E, warn: W, required: false, count: false });
  for (const [what, re] of [["fact tokens", /fact tokens differ/], ["a number not in the Arabic", /number 5 /], ["a placeholder", /placeholder/],
    ["Arabic letters", /Arabic letters/], ["a list length", /has 1 items, the Arabic 2/]]) if (!got.some((m) => re.test(m))) err("validate-content self-test", `the English check missed ${what}`);
  const miss = (required) => { const r = []; enParity({ step_ar: "خطوة" }, "self-test", { err: (w, m) => r.push("E"), warn: (w, m) => r.push("W"), required, count: false }); return r.join(""); };
  if (miss(false) !== "W" || miss(true) !== "E") err("validate-content self-test", "a missing English must be a warning, and an error with --en-required");
  const ok = []; enParity({ q_ar: "كم {{fact:a}} في 100 ساعة؟", q_en: "How much {{fact:a}} in 100 hours?" }, "self-test", { err: (w, m) => ok.push(m), warn: (w, m) => ok.push(m), count: false });
  if (ok.length) err("validate-content self-test", "the English check flagged a correct translation: " + ok[0]);
  // a fact whose value is Arabic words, cited in an English text: an error, unless the fact has its English
  const wf = (f) => { const r = []; enParity({ text: "منذ {{fact:x.y}}", text_en: "Since {{fact:x.y}}" }, "self-test", { err: (w, m) => r.push(m), warn: (w, m) => r.push(m), count: false, facts: new Map([["x.y", f]]) }); return r; };
  if (!wf({ value: "2019 أو 2020", unit: "" }).some((m) => /value is Arabic words/.test(m)) || wf({ value: "2019 أو 2020", unit: "", value_en: "2019 or 2020" }).length || !wf({ value: 5, unit: "قدم" }).length)
    err("validate-content self-test", "the English check must refuse a cited fact whose value or unit is Arabic words, and accept it with value_en / unit_en"); }
if (fs.existsSync(ckFile) && !ONLY.length) for (const h of rd("content/c172/cockpit.json").hotspots) enParity(h, `c172/cockpit.json ${h.id}`);

// ---- motion blocks (tools/SPEC.md): the scene exists and is of the block's kind, the steps rise from 0, one motion a lesson, short steps;
// and no block of a type render.mjs does not know (it would vanish from the page without a word)
function motionErrors(body, scenes = SCENES) {
  const out = [], M = body.filter((b) => b.type === "motion");
  for (const b of body) if (!BLOCKS.includes(b.type)) out.push(`block type ${b.type} is unknown to site/v2/render.mjs: it would not be shown`);
  if (M.length > 1) out.push(`${M.length} motion blocks (one at most)`);
  for (const b of M) { const s = scenes[b.scene], at = (b.steps || []).map((x) => x.at);
    if (!s) out.push(`motion: unknown scene ${b.scene} (site/v2/motion/scenes)`); else if (s.kind !== b.kind) out.push(`motion: scene ${b.scene} is ${s.kind}, the block says ${b.kind}`);
    if (at[0] !== 0 || at.some((x, i) => i && !(x > at[i - 1]))) out.push(`motion: steps must rise from 0 (${at.join(", ")})`);
    (b.steps || []).forEach((x, i) => { if (x.show != null && !(x.show > x.at && x.show <= (at[i + 1] ?? 1.0001) - 0.0001)) out.push(`motion: step ${i + 1} stands at ${x.show}, outside its own stretch (${x.at} to ${at[i + 1] ?? 1})`); });
    for (const x of b.steps || []) if (words(x.text) > 40) out.push(`motion: a step has ${words(x.text)} words (40 at most): «${x.text.slice(0, 40)}»`);
    if (s) for (const k of s.facts || []) if (!FK.has(k)) out.push(`motion: scene ${b.scene} draws an unknown fact ${k}`); }
  return out;
}
{ const S = { a_b: { kind: "flow", facts: [] } }, st = (...a) => a.map((at) => ({ at, text: "نص الخطوة" })), T = (b, re, what) => { const m = motionErrors(b, S); if (re ? !m.some((x) => re.test(x)) : m.length) err("validate-content self-test", `the motion check: ${what}`); };
  const g = { type: "motion", scene: "a_b", kind: "flow", steps: st(0, 0.3, 0.6) };
  T([g], null, "flagged a good block"); T([{ ...g, scene: "zzz" }], /unknown scene/, "missed an unknown scene"); T([{ ...g, kind: "model" }], /the block says/, "missed a wrong kind"); T([{ ...g, steps: st(0, 0.6, 0.3) }], /must rise/, "missed steps out of order");
  T([{ ...g, steps: st(0, 0.3, 0.6).map((x, i) => (i === 1 ? { ...x, show: 0.7 } : x)) }], /outside its own stretch/, "missed a step that stands in the next one"); T([{ ...g, steps: st(0, 0.3, 0.6).map((x, i) => ({ ...x, show: [0.2, 0.5, 1][i] })) }], null, "flagged good standing points");
  T([g, g], /one at most/, "missed a second motion"); T([{ type: "zoom" }], /unknown to/, "missed an unknown block type"); }

// ---- lessons
const vl = schema("lesson"); const counts = { engineer: 0, pilot: 0, parts: 0 };
for (const track of ["engineer", "pilot"]) {
  const dir = path.join(ROOT, "content/c172/lessons", track); const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
  const ids = new Set();
  for (const c of CAT[track]) {
    if (ONLY.length && !ONLY.includes(c.id)) continue;
    const f = `${c.id}.json`;
    if (!files.includes(f)) { if (!PARTIAL) err(`${track}/${f}`, "missing"); continue; }
    const where = `${track}/${f}`; let L; try { L = rd(`content/c172/lessons/${track}/${f}`); } catch (e) { err(where, "invalid JSON: " + e.message); continue; }
    counts[track]++; ids.add(L.id); check(vl, L, where);
    if (L.id !== c.id || L.track !== track || L.module !== c.module || L.order !== c.order || L.title_ar !== c.title_ar || L.title_en !== c.title_en) err(where, "id/track/module/order/titles must equal the catalog");
    if (track === "engineer" && !(L.ata || []).length) err(where, "engineer lessons need ata[]"); if (track === "pilot" && !("acs" in L)) err(where, "pilot lessons need acs[]");
    common(L, where); claimRules(L, where, warn, err); enParity(L, where);
    if (!(L.sources || []).some((s) => SID.get(s.id)?.license === "us-gov-public-domain")) err(where, "needs at least one U.S.-government public source");
    const arBody = texts(L.body.filter((b) => b.type !== "motion")).filter(([k]) => !k.endsWith("_en")).map((x) => x[1]).join(" ");   // the Arabic body (its English is not counted)
    const bodyWords = words(arBody); if (bodyWords < 500 || bodyWords > 1000) err(where, `body has ${bodyWords} words (500–1000)`);
    for (const t of L.key_terms || []) if (!GID.has(t)) err(where, `key_terms: unknown glossary term ${t}`);
    for (const p of [...(L.parts || []), ...L.body.filter((b) => b.type === "show3d").flatMap((b) => b.parts)]) if (!PID.has(p)) err(where, `unknown part ${p}`);
    for (const h of [...(L.cockpit || []), ...L.body.filter((b) => b.type === "cockpit").flatMap((b) => b.hotspots)]) if (!CK.has(h)) err(where, `unknown cockpit hotspot ${h}`);
    for (const b of L.body) if (b.type === "diagram" && !DIAG.has(b.diagram)) err(where, `unknown diagram ${b.diagram}`);
    for (const m of motionErrors(L.body)) err(where, m);
    if (c.order > 100 && !L.body.some((b) => b.type === "motion")) err(where, "a lesson of an expansion needs its motion");
    if (L.summary_ar.length > 300) err(where, "summary_ar longer than 300 characters");
    for (const q of L.quiz) if (new Set(q.choices_ar).size !== 4) err(where, `quiz «${q.q_ar.slice(0, 30)}»: choices must differ`);
    const nrFacts = [...texts(L).join(" ").matchAll(/\{\{fact:([^}]+)\}\}/g)].map((m) => FK.get(m[1])).filter((f) => f && f.status === "needs_review");
    if (nrFacts.length && !L.needs_review.length) warn(where, `uses needs_review facts (${nrFacts.map((f) => f.key).join(", ")}) without a needs_review entry`);
    const bare = plain(arBody).match(/(?<![\w.\-/])\d{2,}(?![\w.\-/])/g); if (bare) warn(where, `bare numbers without unit (check they are not technical values): ${[...new Set(bare)].slice(0, 8).join(" ")}`);
  }
  for (const f of files) if (!CAT[track].some((c) => `${c.id}.json` === f)) err(`${track}/${f}`, "not in the catalog");
}

// ---- parts
const vp = schema("part"); const pdir = path.join(ROOT, "content/c172/parts"); const pfiles = fs.existsSync(pdir) ? fs.readdirSync(pdir).filter((f) => f.endsWith(".json")) : [];
const LIDS = new Set([...CAT.engineer, ...CAT.pilot].map((l) => l.id));
// one Arabic name has one English in the app's dictionary: a lesson called like a part must carry the part's English name
{ const en = new Map(PCAT.map((p) => [p.name_ar, p])); for (const l of [...CAT.engineer, ...CAT.pilot]) { const p = en.get(l.title_ar); if (p && p.name_en !== l.title_en) err(`catalog/${l.id}`, `title «${l.title_en}» but the part ${p.id} of the same Arabic name is «${p.name_en}»`); } }
// the mark «الموقع تقريبي» (place_approx: true) promises that somebody is still to settle the place: one needs_review claim must say so. Tried on every run with a card that has it and one that has not
const approxError = (P) => (P.place_approx && !(P.needs_review || []).some((n) => /مكان|موضع|مواضع|موقع|مواقع/.test(n.claim_ar || "")) ? "place_approx: needs_review has no claim about the place (مكان / موضع / موقع)" : "");
{ const n = (claim_ar) => ({ place_approx: true, needs_review: [{ claim_ar, reason: "x" }] }); if (!approxError(n("عددها على الطائرة.")) || !approxError({ place_approx: true }) || approxError(n("مكان القطعة على البطن.")) || approxError({ needs_review: [] })) err("validate-content self-test", "the check of place_approx"); }
for (const c of PCAT) {
  if (ONLY.length && !ONLY.includes(c.id)) continue;
  const f = `${c.id}.json`, where = `parts/${f}`;
  if (!pfiles.includes(f)) { if (!PARTIAL) err(where, "missing"); continue; }
  let P; try { P = rd(`content/c172/parts/${f}`); } catch (e) { err(where, "invalid JSON: " + e.message); continue; }
  counts.parts++; check(vp, P, where);
  if (P.id !== c.id || P.no !== c.no || P.group !== c.group || P.name_ar !== c.name_ar || P.name_en !== c.name_en || P.ata !== c.ata) err(where, "id/no/group/names/ata must equal the catalog");
  if (c.show && P.schematic) err(where, "a part of an expansion is a real shape in its place, never schematic");
  if (c.show && !((P.pilot_notes_ar || []).length && (P.inspection_ar || []).length && (P.explode || []).some((x) => x))) err(where, "a part of an expansion needs notes for the student, what to inspect and a way out of its parent (explode)");
  { const m = approxError(P); if (m) err(where, m); }
  if (c.schematic && P.schematic !== true) err(where, "the catalog marks this part as schematic (internal): schematic must be true");
  if (!P.schematic && !(P.mesh_nodes || []).length) err(where, "needs mesh_nodes[] or schematic:true");
  if (NODES) for (const n of P.mesh_nodes || []) if (!NODES.has(n)) err(where, `mesh node ${n} is not in the model`);
  if (c.verify && P.status !== "needs_review" && P.status !== "reviewed") err(where, "parts marked verify in appendix C start as needs_review");
  const w = words(P.description_ar); if (w < 80 || w > 200) err(where, `description_ar has ${w} words (80–200)`);
  common(P, where); claimRules(P, where, warn, err); enParity(P, where);
  for (const r of P.related) if (!PID.has(r)) err(where, `related: unknown part ${r}`);
  for (const l of P.lessons) if (!LIDS.has(l)) err(where, `lessons: unknown lesson ${l}`);
}
for (const f of pfiles) if (!PCAT.some((c) => `${c.id}.json` === f)) err(`parts/${f}`, "not in the catalog");

// ---- the texts of the cockpit's subscriber modes (PAID: served by /api/cockpit/1, never published): schema, facts, sources, no free number,
// and every checklist step's hotspot exists on the panel it is shown on (a hotspot of panel "both" is on both)
// BIRJIS_CKM=<file>: check that file in place of content/c172/cockpit-modes.json (tests/sim/checklists.test.mjs, a broken copy in a temp dir)
const ckmFile = process.env.BIRJIS_CKM ? path.resolve(process.env.BIRJIS_CKM) : path.join(ROOT, "content/c172/cockpit-modes.json");
if (fs.existsSync(ckmFile) && !ONLY.length) { const M = JSON.parse(fs.readFileSync(ckmFile, "utf8")), where = "c172/cockpit-modes.json"; check(schema("cockpit-modes"), M, where); enParity(M, where);
  // the MFD checklists (mfd_checklists, step B6-A): their {{v:id}} tokens name rows of the simulator's numbers, their sources exist.
  // Only there: the flat cockpit and the app resolve {{fact:}} alone, so a {{v:}} in an old step or a sim/fail text is an error (review of
  // B6-A). The rest of the file is walked without the values, mfd_checklists with them (its facts still listed in the file's facts_used).
  const VALS = new Map(rd("data/c172s-training-values.json").values.map((r) => [r.id, r]));
  if (M.mfd_checklists) for (const s of M.mfd_checklists.sources || []) if (!SID.has(s.id)) err(where, `mfd_checklists: unknown source ${s.id}`);
  if (Array.isArray(M.checklist)) { const { mfd_checklists: MC, ...rest } = M; common(rest, where);
    if (MC) common({ ...MC, sources: [], facts_used: M.facts_used || [] }, `${where} mfd_checklists`, { values: VALS });
    const PANEL = fs.existsSync(ckFile) ? new Map(rd("content/c172/cockpit.json").hotspots.map((h) => [h.id, h.panel])) : new Map();
    M.checklist.forEach((st, i) => { for (const [p, id] of Object.entries(st.hotspots || {})) {
      if (!(st.panels || []).includes(p)) err(where, `checklist step ${i + 1}: a ${p} hotspot on a step not shown on the ${p} panel`);
      else if (!CK.has(id)) err(where, `checklist step ${i + 1}: unknown cockpit hotspot ${id}`);
      else if (PANEL.size && PANEL.get(id) !== p && PANEL.get(id) !== "both") err(where, `checklist step ${i + 1}: hotspot ${id} is not on the ${p} panel (it is on ${PANEL.get(id)})`); } });
    for (const p of ["nxi", "classic"]) if (!M.checklist.some((st) => (st.panels || []).includes(p))) err(where, `no checklist step for the ${p} panel`); } }
else if (!fs.existsSync(ckmFile)) err("c172/cockpit-modes.json", "missing: the cockpit's checklist, simulation and failure texts (served by /api/cockpit/1)");

if (WARN) warnings.forEach((w) => console.log("WARN", w));
errors.forEach((e) => console.log("ERROR", e));
console.log(`warnings=${warnings.length}${PARTIAL ? " (partial)" : ""}`);
console.log(`engineer=${counts.engineer} pilot=${counts.pilot} parts=${counts.parts} en_missing=${enMissing}/${enFields}${EN_REQUIRED ? " (en-required)" : ""} errors=${errors.length}`);
process.exit(errors.length ? 1 : 0);
