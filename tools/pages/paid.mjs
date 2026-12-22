#!/usr/bin/env node
// Bundles the PAID content (lesson bodies, detailed part cards, the cockpit modes' texts, and the airliner library's lessons and sub-part
// details that tools/pages/legacy_split.mjs took out of the site page) into build/paid/content.json. That file is imported by
// netlify/functions/content.mjs, so it travels inside the function bundle and NEVER inside the publish folder (dist/site).
// Drafts are included only when PUBLISH_DRAFTS=true or in a deploy preview / branch deploy (CONTEXT), so production serves only
// reviewed and published lessons (BRIEF: workstream_lessons, publishing policy).
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { summarize } from "../../netlify/lib/paid_summary.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const ls = (d) => (fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith(".json")).sort() : []);
export function publishDrafts(e = process.env) { return e.PUBLISH_DRAFTS === "true" || ["deploy-preview", "branch-deploy"].includes(e.CONTEXT || ""); }
// a fact as the bundles carry it (the content function, the app's data, the cockpit): its value and unit, with their English when the value
// or unit is words (value_en / unit_en: render.mjs factText in English), its status and source
export const factOut = (f) => ({ value: f.value, unit: f.unit, ...(f.value_en != null ? { value_en: f.value_en } : {}), ...(f.unit_en != null ? { unit_en: f.unit_en } : {}), status: f.status, source_id: f.source_id });
export function loadFacts() { let F = rd("content/facts/c172s.json"); for (const f of ls("content/facts.d")) for (const x of rd("content/facts.d/" + f)) if (!F.some((y) => y.key === x.key)) F = [...F, x]; return F; }
export function loadGlossary() { let G = rd("content/glossary.json"); for (const f of ls("content/glossary.d")) for (const x of rd("content/glossary.d/" + f)) if (!G.some((y) => y.id === x.id)) G = [...G, x]; return G; }
export function loadLessons() { const out = []; for (const t of ["engineer", "pilot"]) for (const f of ls(`content/c172/lessons/${t}`)) out.push(rd(`content/c172/lessons/${t}/${f}`)); return out; }
export function loadParts() { return ls("content/c172/parts").map((f) => rd("content/c172/parts/" + f)); }
// the texts of the cockpit's subscriber modes (checklist steps, simulation and failure explanations): served by /api/cockpit/1 only
export function loadCockpitModes() { return fs.existsSync(path.join(ROOT, "content/c172/cockpit-modes.json")) ? rd("content/c172/cockpit-modes.json") : null; }
// the cockpit modes' texts as /api/cockpit/1 serves them and the private review copy carries them: each Arabic text with its English
// sibling when it has one (sim_intro_ar + sim_intro_en; the checklist steps' phase_en / step_en and the failures' effect_en travel inside
// their objects), so the English is paid exactly where the Arabic is
export function cockpitModesPayload(ck) {
  if (!ck) return null; const o = { checklist: ck.checklist };
  for (const k of ["sim_intro", "sim_realign", "fail_intro"]) { o[k + "_ar"] = ck[k + "_ar"]; if (typeof ck[k + "_en"] === "string" && ck[k + "_en"]) o[k + "_en"] = ck[k + "_en"]; }
  o.failures = ck.failures; o.facts_used = ck.facts_used || [];
  if (ck.flight_walk) o.flight_walk = ck.flight_walk;   // the walk-around cards' words (Phase 6, M7, site/v2/flight/walkaround.js)
  if (ck.flight_radio) o.flight_radio = ck.flight_radio;   // the radio calls' words (Phase 6, M8, site/v2/flight/radio_view.js)
  // the MFD checklists' texts (step B6-A, docs/flight-contract.md «Step B6, checklists»): paid like the rest, last, only when present
  if (ck.mfd_checklists) o.mfd_checklists = ck.mfd_checklists;
  if (ck.flight_game) o.flight_game = ck.flight_game;   // the flight game's mission briefings and coach lines (Phase 6, sim/assist.js)
  return o;
}
// free lessons: none (the owner's decision, config/access.json free_lessons: false: every lesson needs an activation code). With true: the
// first lesson of each unit (module), by catalog order, and the first of each library book (legacy_split.mjs)
export const freeLessons = () => rd("config/access.json").free_lessons === true;
export function freeLessonIds() { const s = new Set(); if (!freeLessons()) return s; for (const t of ["engineer", "pilot"]) { const seen = new Set(); for (const c of rd(`content/catalog/${t}.json`)) if (!seen.has(c.module)) { seen.add(c.module); s.add(c.id); } } return s; }
export const visible = (doc, drafts) => doc.status === "published" || doc.status === "reviewed" || (drafts && (doc.status === "draft" || doc.status === "needs_review"));
export function build(e = process.env) {
  const drafts = publishDrafts(e), facts = loadFacts(), free = freeLessonIds();
  const lessons = {}, parts = {};
  for (const L of loadLessons()) if (visible(L, drafts)) lessons[L.id] = { ...L, free: free.has(L.id) };
  for (const P of loadParts()) if (visible(P, drafts) || drafts) parts[P.id] = P;
  const legacy = fs.existsSync(path.join(ROOT, "build/paid/legacy.json")) ? rd("build/paid/legacy.json") : { sections: [2, 3], hand: {} };
  const ck = loadCockpitModes(), cockpit_modes = cockpitModesPayload(ck);   // lessons and part cards travel whole: their *_en with them
  const out = { generated: new Date().toISOString(), publish_drafts: drafts, lessons, parts, cockpit_modes, legacy: { sections: legacy.sections, hand: legacy.hand, en: legacy.en || {}, parts: legacy.parts || {}, parts_en: legacy.parts_en || {} },
    facts: Object.fromEntries(facts.map((f) => [f.key, factOut(f)])),
    glossary: Object.fromEntries(loadGlossary().map((g) => [g.id, { ar: g.ar, en: g.en, status: g.status }])),
    sources: Object.fromEntries(rd("content/sources.json").map((s) => [s.id, { title: s.title, url: s.url, license: s.license, ...(s.title_en ? { title_en: s.title_en } : {}) }])) };   // public (C7D, site-data.js); /api/lesson/1 sends the lesson's own
  fs.mkdirSync(path.join(ROOT, "build/paid"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "build/paid/content.json"), JSON.stringify(out));
  fs.writeFileSync(path.join(ROOT, "build/paid/ready.json"), JSON.stringify(summarize(out)));   // counts only, read by checkout and /api/sections (R080)
  return { lessons: Object.keys(lessons).length, parts: Object.keys(parts).length, cockpit_steps: ck ? ck.checklist.length : 0, legacy: Object.keys(out.legacy.hand || {}).length, legacy_parts: Object.keys(out.legacy.parts).length, drafts };
}
if (import.meta.url === `file://${process.argv[1]}`) console.log("paid content:", JSON.stringify(build()));
