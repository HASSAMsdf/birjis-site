// The cockpit's English (site/v2/flight/i18n.js, i18n_words.js): node --test tests/sim/i18n.test.mjs
// It reads every Arabic text of the flight page's code (site/v2/flight/*.js), of the simulator (sim/*.js: the words it hands to the
// page) and of the public data, and asks the dictionary for each. One without an English is printed with its file and line: after a
// merge or a new sentence run this file, and write the English of what it names into i18n_words.js (the format is told there).
// A text is taken as the student sees it: the pieces of a template with each side of its «a ? b : c», «5» in every other hole, cut at
// its HTML tags, its labels (aria-label, title …) by themselves.
import { createRequire } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "acorn";
import { createTranslator, pairsOf, plainOf } from "../../site/v2/flight/i18n.js";
import { simHints } from "../../site/v2/flight/modes.js";
import { WORDS } from "../../site/v2/flight/i18n_words.js";
import { makeParams } from "../../sim/params.js";
import { factOut, loadFacts } from "../../tools/pages/paid.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..") + "/";
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const LET = /[\u0620-\u065f\u066e-\u06d3]/, HOLE = "\u0001";
const CONTROLS = J("data/cockpit-controls.json"), CK = J("content/c172/cockpit.json"), MISSIONS = J("data/missions.json"), WORLD = J("data/world.json");
const P = makeParams(J("data/c172s-training-values.json"));
const facts = Object.fromEntries(loadFacts().map((f) => [f.key, factOut(f)]));   // as the page has them (birjis:facts, tools/pages/build.mjs)
const full = () => pairsOf(createTranslator(), { CONTROLS, CK, MISSIONS, WORLD, FACTS: facts, P });

// ---- the texts of a file
const MAX = 48;   // the ways to fill one template that are tried
const WRAP = new Set(["esc", "bidi"]);   // the functions that hand a text on as it is
const inside = (n) => n.arguments.find((a) => ways(a).some((x) => LET.test(x)));
// ["على المدرج ", L(rwy), "، جاهزة للإقلاع"], ["…", { ltr: "3/25" }, "…"]: a sentence in pieces (freeflight.js, ui.js toast)
const isPieces = (n) => n.type === "ArrayExpression" && n.elements.some((e) => e && e.type === "Literal" && typeof e.value === "string") && n.elements.some((e) => e
  && ((e.type === "CallExpression" && e.callee.name === "L") || (e.type === "ObjectExpression" && e.properties.some((p) => p.key && p.key.name === "ltr"))));
function ways(n) {
  if (!n) return [HOLE];
  if (n.type === "Literal") return [typeof n.value === "string" ? n.value : HOLE];
  if (n.type === "TemplateLiteral") return n.quasis.reduce((acc, q, i) => cross(cross(acc, [q.value.cooked]), i < n.expressions.length ? ways(n.expressions[i]) : [""]), [""]);
  if (n.type === "BinaryExpression" && n.operator === "+") return cross(ways(n.left), ways(n.right));
  if (n.type === "ConditionalExpression") { const w = [...new Set([...ways(n.consequent), ...ways(n.alternate)])]; return w.includes(HOLE) ? w.filter((x) => x) : w; }   // «a ? name : ""» is a hole
  if (n.type === "LogicalExpression") return [...new Set([...ways(n.right), HOLE])];
  if (isPieces(n)) return n.elements.reduce((acc, e) => cross(acc, ways(e)), [""]);
  if (n.type === "CallExpression" && WRAP.has(n.callee.name) && inside(n)) return ways(inside(n));
  return [HOLE];
}
const cross = (a, b) => { const out = []; for (const y of b) for (const x of a) if (out.length < MAX) out.push(x + y); return out; };
const isText = (n) => (n.type === "Literal" && typeof n.value === "string") || n.type === "TemplateLiteral" || (n.type === "BinaryExpression" && n.operator === "+") || isPieces(n);
function pieces(s) {
  if (!/<[a-z/!]/i.test(s)) return [s];
  const out = [...s.matchAll(/(?:aria-label|title|placeholder|alt|aria-valuetext)="([^"]*)"/g)].map((m) => m[1]);
  return [...out, ...s.replace(/<\/?bdi[^>]*>/g, "").split(/<[^>]*>/)];
}
function textsOf(src) {
  const ast = parse(src, { ecmaVersion: "latest", sourceType: "module", locations: true }), out = [];
  const taken = new Set();   // the texts inside a template already read with it
  const take = (n) => {
    if (!n) return;
    taken.add(n);
    if (n.type === "TemplateLiteral") n.expressions.forEach(take);
    else if (n.type === "BinaryExpression" && n.operator === "+") { take(n.left); take(n.right); }
    else if (n.type === "ConditionalExpression") { take(n.consequent); take(n.alternate); }
    else if (n.type === "LogicalExpression") take(n.right);
    else if (isPieces(n)) n.elements.forEach(take);
    else if (n.type === "CallExpression" && WRAP.has(n.callee.name)) take(inside(n));
  };
  (function walk(n) {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (n.type === "VariableDeclarator" && NOT_SHOWN[n.id.name]) return;
    if (typeof n.type === "string" && isText(n) && !taken.has(n)) {
      const w = ways(n); take(n);
      for (const s of w) if (LET.test(s)) for (const x of pieces(s)) { const t = x.replace(/\s+/g, " ").trim(); if (LET.test(t)) out.push({ line: n.loc.start.line, s: t }); }
    }
    for (const k of Object.keys(n)) if (k !== "loc") walk(n[k]);
  })(ast);
  return out;
}
// the text with something in its holes: a number, or nothing («انعطف${" يساراً" or ""} إلى …»)
function fills(s) {
  const k = Math.min(4, s.split(HOLE).length - 1);
  return Array.from({ length: 2 ** k }, (_, m) => { let i = 0; return s.replaceAll(HOLE, () => ((m >> i++) & 1 ? "" : "5")); });
}
const files = (dir) => fs.readdirSync(ROOT + dir).filter((f) => f.endsWith(".js") && !f.startsWith("i18n")).map((f) => `${dir}/${f}`);

// ---- what has no English of its own, and why
const NOT_SHOWN = { UNIT_WORDS: "ui.js: the Arabic unit words looked for after a number, never written" };
const PART = {   // pieces of a longer sentence the dictionary has whole
  "ومعيار آخر يظهر": "mission_view.js moreWords(): always with «في التقييم.»", "ومعياران آخران يظهران": "the same",
  "و\u0001 معايير أخرى تظهر": "the same", "و\u0001 معياراً آخر يظهر": "the same", "\u0001 في التقييم.": "the same",
  "؛ وعدّادا السرعة والارتفاع الاحتياطيان يعملان الآن لأنهما لا يحتاجان كهرباء، والأفق الاحتياطي يعمل بفاكيوم المحرك": "modes.js simHints(): the end of its sentence, asked whole below",
  "؛ وعدّادا السرعة والارتفاع الاحتياطيان يعملان الآن لأنهما لا يحتاجان كهرباء، أما الأفق الاحتياطي فيدور بفاكيوم المحرك وعليه علم GYRO حتى يشتغل المحرك": "the same",
  "فُحصت": "walkaround.js: «فُحصت 3 من 25»", "من": "the same",
};

test("every Arabic text of the flight page's code and of the simulator has its English", () => {
  const tr = full(), miss = [], seen = new Set(); let n = 0;
  for (const f of [...files("site/v2/flight"), ...files("sim")]) for (const { line, s } of textsOf(fs.readFileSync(ROOT + f, "utf8"))) {
    if (seen.has(s)) continue; seen.add(s); n++;
    if (PART[s] || fills(s).some((x) => tr.t(x) != null)) continue;
    miss.push(`${f}:${line}  ${s.replaceAll(HOLE, "…")}`);
  }
  assert.ok(n > 700, `${n} texts read`);
  assert.deepEqual(miss, [], `without an English in site/v2/flight/i18n_words.js:\n${miss.join("\n")}\n`);
});

test("every public text of the data has its English: the 173 controls, the 83 instruments, the missions, the training world", () => {
  const tr = full(), miss = []; let n = 0;
  const plain = plainOf(facts, P);
  const ask = (where, x) => { if (typeof x !== "string" || !LET.test(x)) return; n++; const e = tr.t(plain(x)); if (e == null || LET.test(e)) miss.push(`${where}: ${x}`); };
  // the claims under checking of the instruments (needs_review) are on their cards; `condition`, `about` … are notes to the makers
  const KEYS = /(^claim|_ar)$/, OUT = /^(confirm_why_ar|condition_ar)$/;
  (function walk(o, w) { if (Array.isArray(o)) o.forEach((x, i) => walk(x, `${w}[${x && x.id ? x.id : i}]`)); else if (o && typeof o === "object") for (const k in o) typeof o[k] === "string" ? KEYS.test(k) && !OUT.test(k) && ask(`${w}.${k}`, o[k]) : walk(o[k], `${w}.${k}`); })({ CONTROLS, CK, MISSIONS, WORLD }, "");
  for (const [w, m] of [["groups", CONTROLS.groups], ["cameras", CONTROLS.cameras]]) for (const k in m) ask(`${w}.${k}`, m[k]);
  for (const r of CONTROLS.cb_rows) ask("cb_rows", r.label_ar);
  assert.equal(CONTROLS.controls.length, 173); assert.ok(n > 600, `${n} texts`);
  assert.deepEqual(miss, [], `without an English:\n${miss.join("\n")}\n`);
});

test("the control's own English is what the data says, and no English has an Arabic letter in it", () => {
  const tr = full(), plain = plainOf(facts, P);
  for (const c of CONTROLS.controls) { assert.equal(tr.t(plain(c.fn_ar)), plain(c.fn_en, true).replace(/\s+/g, " ").trim(), c.id); }
  const names = new Map(); for (const c of CONTROLS.controls) names.set(c.name_ar, [...(names.get(c.name_ar) || []), c.name_en]);
  for (const [ar, en] of names) assert.ok(en.includes(tr.t(ar)), `${ar}: ${tr.t(ar)}`);
  for (const [k, v] of Object.entries(WORDS)) { const e = typeof v === "function" ? ["1", "2", "3", "11"].map((x) => v(x, x, x, x)).join(" ") : v; assert.ok(e && !LET.test(e), `${k}: ${e}`); }
});

test("the forms: a number, a name or a whole sentence in a hole; the most words first; the marks and the numbers around the words", () => {
  const { t, learn } = createTranslator();
  assert.equal(t("طيران"), "Fly");
  assert.equal(t("  طيران : "), "Fly:");
  assert.equal(t("بلا معنى مسجّل"), null);
  assert.equal(t("GPS 118.5"), "GPS 118.5");
  assert.equal(t("حركة السدرة 118.50"), null, "a name the public data brings, not the dictionary");
  assert.equal(full().t("حركة السدرة 118.50"), "Sidra traffic 118.50");
  assert.equal(t("و3 معايير أخرى تظهر في التقييم."), t("و7 معايير أخرى تظهر في التقييم.").replace("7", "3"));
  // the subscriber's texts: pairs of the answer itself (X and X_en, X_ar and X_en, lists side by side); one without an English stays null
  learn({ a: { line_ar: "سطر تجريبي", line_en: "A test line" }, steps: ["خطوة أولى تجريبية", "خطوة ثانية تجريبية"], steps_en: ["Test step one", "Test step two"], tip: "نصيحة بلا إنجليزي" });
  assert.deepEqual([t("سطر تجريبي"), t("خطوة ثانية تجريبية"), t("نصيحة بلا إنجليزي")], ["A test line", "Test step two", null]);
});

test("a long row of names (a group's button on a phone tells sixty of them) has its English at once, and one unknown name in it does not stop the page", () => {
  const tr = full(), short = (x) => String(x).replace(/\s*\([^)]*\)\s*$/, ""), names = CONTROLS.controls.map((c) => c.name_ar);
  const timed = (x) => { const t0 = performance.now(), r = tr.t(x); return [r, performance.now() - t0]; };
  for (const list of [names, names.map(short), names.slice(0, 60), [...names].reverse()]) {
    const [r, ms] = timed(list.join("، "));
    assert.ok(r && !LET.test(r), `${list.length} names: ${String(r).slice(0, 200)}`);
    assert.equal(r.split(", ").length >= list.length, true, "every name is there");
    assert.ok(ms < 1500, `${list.length} names in ${ms.toFixed(0)} ms`);
  }
  const [bad, ms] = timed([...names.slice(0, 40), "كلمة لا إنجليزي لها", ...names.slice(40, 80)].join("، "));
  assert.equal(bad, null); assert.ok(ms < 1500, `an unknown name in the row: ${ms.toFixed(0)} ms`);
});

test("simHints: the sentence of a dark panel, whole", () => {
  const { t } = full(), txt = (s) => s.replace(/<[^>]*>/g, "");
  for (const variant of ["2017-2022", "2023+"]) for (const vac of [0, 5]) for (const l of simHints({ out: { pwr: { pfd: false, mfd: false }, vac_inhg: vac }, sw: {} }, variant, P)) assert.ok(t(txt(l)), txt(l));
});

test("the subscriber's texts (content/c172/cockpit-modes.json): every one has its English beside it; the texts are not printed here", () => {
  const M = J("content/c172/cockpit-modes.json"), tr = full(), plain = plainOf(facts, P), miss = []; let n = 0;
  tr.learn(M, plain);
  (function walk(o, w) { for (const k in o) { const v = o[k], at = `${w}.${k}`; if (typeof v === "string") { if (LET.test(v) && !/note|needs_review|claim/.test(at)) { n++; if (tr.t(plain(v)) == null) miss.push(at); } } else if (v && typeof v === "object") walk(v, at); } })(M, "modes");
  assert.ok(n > 300, `${n} texts`);
  assert.deepEqual(miss, []);
});

test("no English of the page says a subscriber's sentence (tests/lib/en_probes.cjs: what tests/security_test.mjs looks for in dist/site); write it in other words", () => {
  const req = createRequire(import.meta.url), { probes } = req("../lib/en_probes.cjs")(), { probeHits } = req("../lib/leak.cjs");
  const own = [...Object.entries(WORDS).map(([ar, en]) => [ar, String(en)]), ...J("data/cockpit-controls.json").controls.flatMap((c) => [[c.id, c.name_en], [c.id, c.fn_en]])].filter(([, en]) => typeof en === "string");
  const hits = probeHits(own.map(([, en]) => en), probes.map((p) => p[2])).map(([pi, ti]) => `${own[ti][0]}: the same words as ${probes[pi][0]} ${probes[pi][1]}`);
  assert.ok(probes.length > 10000, `${probes.length} probes`);
  assert.deepEqual(hits, []);
});
