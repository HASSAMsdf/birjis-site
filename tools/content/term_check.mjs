#!/usr/bin/env node
// R048 — glossary terms used consistently, with the English (and the ATA chapter) at the first mention.
// The rule (.claude/skills/authoring-lessons/reference/style-guide.md, «اللغة»): the first mention of a term is the glossary's Arabic,
// then in brackets the English and the ATA: «دفة الاتجاه (Rudder, ATA 27)»; after that the same Arabic word only.
// For every key_term of every Cessna lesson (content/c172/lessons/{engineer,pilot}) this measures:
//   used    the glossary's Arabic term (or the Arabic alternative in its own brackets, or one side of « / ») appears in the lesson's
//           running text: the text of text and callout blocks, steps items, check questions and answers, in body order. Headings,
//           callout and steps titles, show3d / cockpit labels and diagram captions are titles: a term there is reported, not counted.
//   en      its first mention in the running text is followed, within the same phrase, by brackets holding the English: «ok» when they
//           share a word with the glossary's English (or its abbreviation), «other» when they hold other English, «none» without.
//           «later» = the first mention has no English but a later mention has it (fixable by moving the brackets).
//   ata     those brackets give «ATA <chapter>» equal to the glossary's ata. Counted for the engineer lessons when the glossary entry
//           has an ata (the engineer book is organised by ATA chapter, and the style guide's example is an engineer lesson); the pilot
//           lessons' ATA is reported apart, for information.
// Matching ignores diacritics and tatweel, treats أ إ آ as ا, ى as ي, ة as ه, and accepts the article and one-letter prefixes
// (و ف ب ل ك ال لل) on each word, an indefinite or construct form («مطفأة حريق» for «مطفأة الحريق»), and common suffixes (ات ان ين ون
// and the pronoun endings). A broken plural or another word with the same meaning is not matched: those are listed for a person.
// usage: node tools/content/term_check.mjs [--only=E001,P030] [--list] [--json=<file>] [--strict]
//   --list prints every gap; --json writes every term's record; --strict exits 1 when any used term lacks the English at first mention.
// Last line: "TERMS: …" with the counts.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}`));
const ONLY = (arg("only")?.split("=")[1] || "").split(",").filter(Boolean), LIST = !!arg("list"), STRICT = !!arg("strict"), JSONOUT = arg("json")?.split("=")[1];
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));

// ---- the glossary (glossary.json + glossary.d, first definition wins, as in scripts/validate-content.mjs)
const GLOSS = new Map(rd("content/glossary.json").map((g) => [g.id, g]));
for (const f of fs.readdirSync(path.join(ROOT, "content/glossary.d")).filter((f) => f.endsWith(".json")).sort())
  for (const t of rd(`content/glossary.d/${f}`)) if (!GLOSS.has(t.id)) GLOSS.set(t.id, t);

// ---- normalisation with a map back to the original string, so a match can be shown and edited in place
const DROP = /[ً-ٰٟـ]/, MAP = { "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ة": "ه" };
export function norm(s) { let out = "", idx = []; for (let i = 0; i < s.length; i++) { const c = s[i]; if (DROP.test(c)) continue; out += MAP[c] || c; idx.push(i); } idx.push(s.length); return { s: out, idx }; }
const ARABIC = /[؀-ۿ]/, LATIN = /[A-Za-z]/;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PRE = "(?:[وف]?[بلك]?(?:ال|ل)?)", SUF = "(?:ه|ها|هما|هم|هن|ي|ات|ان|ين|ون)?";
function wordRe(w) {
  if (!ARABIC.test(w)) return esc(w);
  let st = w.startsWith("ال") && w.length >= 4 ? w.slice(2) : w;
  if (st.endsWith("ه") && st.length > 2) { const b = esc(st.slice(0, -1)); return `${PRE}(?:${b}ه|${b}ات|${b}ت(?:ه|ها|هما|هم|ي|ان|ين))`; }
  return PRE + esc(st) + SUF;
}
// the Arabic forms of a glossary term: the main term without its bracketed note, the Arabic note itself, and each side of « / »
export function forms(ar) {
  const main = ar.replace(/\s*\([^)]*\)\s*/g, " ").trim(), notes = [...ar.matchAll(/\(([^)]*)\)/g)].map((m) => m[1].trim()).filter((x) => ARABIC.test(x));
  return [...new Set([main, ...notes].flatMap((x) => x.split(/\s+\/\s+/)).map((x) => x.trim()).filter(Boolean))];
}
export function termRe(ar) {
  const alts = forms(ar).map((f) => norm(f).s.split(/\s+/).map(wordRe).join("\\s+"));
  return new RegExp(`(?<![\\p{L}\\p{M}])(?:${alts.join("|")})(?![\\p{L}\\p{M}])`, "gu");
}
// the English words that count as "the glossary's English": every word of 3+ letters except a few function words, and the abbreviation
const STOP = new Set(["the", "and", "for", "with", "from", "into", "per", "via"]);
export const enWords = (en) => new Set((en.toLowerCase().match(/[a-z][a-z0-9\-]+/g) || []).filter((w) => w.length >= 3 && !STOP.has(w)).concat((en.match(/\b[A-Z]{2,}\b/g) || []).map((x) => x.toLowerCase())));

// "English only": a bracket holds the glossary's whole English (without its bracketed note) or its abbreviation
const enMain = (en) => [en.replace(/\s*\([^)]*\)/g, "").trim().toLowerCase(), ...(en.match(/\(([A-Z][A-Z0-9\-]+)\)/g) || []).map((x) => x.slice(1, -1).toLowerCase())].filter((x) => x.length >= 2);
// the brackets after a mention: within 30 characters of the same phrase (no . ، ؛ : ! ? « » or line break in between); a second bracket
// right after the first is read too («المغناطيس (الماغنيتو) (Magneto)»)
export function bracketsAfter(text, end) {
  const tail = text.slice(end, end + 30), stop = tail.search(/[.،؛:!?«»\n]/), open = tail.indexOf("(");
  if (open < 0 || (stop >= 0 && stop < open)) return null;
  let a = end + open, out = [];
  for (let k = 0; k < 2; k++) { const close = text.indexOf(")", a); if (close < 0) break; out.push({ open: a, close, inner: text.slice(a + 1, close) });
    const m = /^\s*\(/.exec(text.slice(close + 1)); if (!m) break; a = close + 1 + m[0].length - 1; }
  return out.length ? out : null;
}
// what is not an English term inside brackets: a lesson id («الدرس P052»), an ACS reference («Area VII, Task D»), a fact token, an ATA
const REF = /\{\{fact:[^}]+\}\}|\b[EP]\d{3}\b|\bArea\s+[IVX]+(?:\s*,\s*Task\s+[A-Z])?|\bTask\s+[A-Z]\b|\bATA\s?\d{2}(?:[\-–]\d{2})?/g;
// a word of the brackets is one of the glossary's English words, or the same word with an ending («placards» for «placard»)
const sameWord = (w, W) => W.has(w) || [...W].some((x) => x.length >= 4 && w.length >= 4 && (w.startsWith(x) || x.startsWith(w)) && Math.abs(w.length - x.length) <= 3);
export function classify(brs, g) {
  if (!brs) return { en: "none", ata: "none", br: null };
  const W = enWords(g.en || "");
  for (const b of brs) { if (!LATIN.test(b.inner.replace(REF, " "))) continue;
    const words = (b.inner.replace(REF, " ").toLowerCase().match(/[a-z][a-z0-9\-]+/g) || []), ok = words.some((w) => sameWord(w, W));
    const am = /\bATA\s?(\d{2})/.exec(b.inner), want = g.ata ? String(g.ata).slice(0, 2) : null;
    return { en: ok ? "ok" : "other", ata: am ? (want && am[1] !== want ? "wrong" : "ok") : "none", br: b }; }
  return { en: "none", ata: "none", br: null };
}
const RUN = (b) => b.type === "text" || b.type === "callout" ? [["text", b.text]] : b.type === "steps" ? (b.items || []).map((x, i) => [`items[${i}]`, x]) : b.type === "check" ? [["q_ar", b.q_ar], ["a_ar", b.a_ar]] : [];
const TITLES = (b) => [["heading", b.heading], ["title", b.title], ["label", b.label], ["caption", b.caption]].filter(([, v]) => typeof v === "string");
// every mention of the term in the running text, in body order: {block, field, start, end, text}
export function mentions(L, g) {
  const re = termRe(g.ar), out = [];
  L.body.forEach((b, bi) => { for (const [field, t] of RUN(b)) { if (typeof t !== "string") continue; const n = norm(t); re.lastIndex = 0; let m;
    while ((m = re.exec(n.s))) { out.push({ block: bi, field, start: n.idx[m.index], end: n.idx[m.index + m[0].length - 1] + 1, text: t }); if (!m[0].length) re.lastIndex++; } } });
  return out;
}
export function checkLesson(L) {
  const recs = [];
  for (const id of L.key_terms || []) { const g = GLOSS.get(id); if (!g) { recs.push({ lesson: L.id, track: L.track, term: id, used: false, unknown: true }); continue; }
    const ms = mentions(L, g), r = { lesson: L.id, track: L.track, term: id, ar: g.ar, en_gloss: g.en, ata_gloss: g.ata || null, used: ms.length > 0, n: ms.length };
    if (!ms.length) { const re = termRe(g.ar), inTitles = L.body.some((b) => TITLES(b).some(([, v]) => { re.lastIndex = 0; return re.test(norm(v).s); }));
      const E = enMain(g.en || ""), enOnly = E.length && L.body.some((b) => RUN(b).some(([, t]) => typeof t === "string" && (t.match(/\(([^)]*)\)/g) || []).some((p) => E.some((e) => p.toLowerCase().includes(e)))));
      r.where = inTitles ? "titles only" : enOnly ? "English only" : "absent"; recs.push(r); continue; }
    const first = ms[0], c = classify(bracketsAfter(first.text, first.end), g);
    Object.assign(r, { en: c.en, ata: c.ata, first: { block: first.block, field: first.field, at: first.text.slice(Math.max(0, first.start - 20), first.end + 30) } });
    if (c.en !== "ok") { const later = ms.slice(1).find((m) => classify(bracketsAfter(m.text, m.end), g).en === "ok"); if (later) r.later = { block: later.block, field: later.field }; }
    r.repeats = ms.slice(1).filter((m) => classify(bracketsAfter(m.text, m.end), g).en === "ok").length;
    recs.push(r); }
  return recs;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const all = [];
  for (const track of ["engineer", "pilot"]) { const dir = path.join(ROOT, "content/c172/lessons", track);
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) { const L = rd(`content/c172/lessons/${track}/${f}`); if (ONLY.length && !ONLY.includes(L.id)) continue; all.push(...checkLesson(L)); } }
  const lessons = new Set(all.map((r) => r.lesson)).size, used = all.filter((r) => r.used), cnt = (a, f) => a.filter(f).length;
  const ataE = used.filter((r) => r.track === "engineer" && r.ata_gloss && r.en === "ok"), ataP = used.filter((r) => r.track === "pilot" && r.ata_gloss && r.en === "ok");
  if (LIST) for (const r of all) {
    if (!r.used) console.log(`${r.lesson} ${r.term} «${r.ar || ""}»: not in the running text (${r.unknown ? "unknown term" : r.where})`);
    else if (r.en !== "ok") console.log(`${r.lesson} ${r.term} «${r.ar}»: first mention without the English (${r.en}${r.later ? ", given later in block " + r.later.block : ""}) «${r.first.at.replace(/\s+/g, " ")}»`);
    else if (r.track === "engineer" && r.ata_gloss && r.ata !== "ok") console.log(`${r.lesson} ${r.term} «${r.ar}»: first mention without ATA ${r.ata_gloss} (${r.ata}) «${r.first.at.replace(/\s+/g, " ")}»`);
  }
  if (JSONOUT) fs.writeFileSync(JSONOUT, JSON.stringify(all, null, 1) + "\n");
  const byTrack = (t) => { const a = all.filter((r) => r.track === t), u = a.filter((r) => r.used); return `${t}: ${u.length}/${a.length} used, English at first mention ${cnt(u, (r) => r.en === "ok")}/${u.length}`; };
  console.log(byTrack("engineer")); console.log(byTrack("pilot"));
  console.log(`not in the running text: ${cnt(all, (r) => !r.used)} (titles only ${cnt(all, (r) => r.where === "titles only")}, English only ${cnt(all, (r) => r.where === "English only")}, absent ${cnt(all, (r) => r.where === "absent")}, unknown ${cnt(all, (r) => r.unknown)})`);
  console.log(`first mention without the English: ${cnt(used, (r) => r.en !== "ok")} (given at a later mention ${cnt(used, (r) => r.en !== "ok" && r.later)}, other English ${cnt(used, (r) => r.en === "other")}, none ${cnt(used, (r) => r.en === "none")}); English repeated after the first mention: ${used.reduce((s, r) => s + (r.repeats || 0), 0)}`);
  console.log(`ATA at first mention: engineer ${cnt(ataE, (r) => r.ata === "ok")}/${ataE.length} (wrong chapter ${cnt(ataE, (r) => r.ata === "wrong")}), pilot (information) ${cnt(ataP, (r) => r.ata === "ok")}/${ataP.length}`);
  console.log(`TERMS: lessons=${lessons} key_terms=${all.length} used=${used.length} english_first=${cnt(used, (r) => r.en === "ok")} ata_engineer=${cnt(ataE, (r) => r.ata === "ok")}/${ataE.length}`);
  process.exit(STRICT && (all.length !== used.length || used.some((r) => r.en !== "ok")) ? 1 : 0);
}
