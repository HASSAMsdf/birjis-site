#!/usr/bin/env node
// Bundles the PAID content (lesson bodies, detailed part cards) into build/paid/content.json. That file is imported by
// netlify/functions/content.mjs, so it travels inside the function bundle and NEVER inside the publish folder (dist/site).
// Drafts are included only when PUBLISH_DRAFTS=true or in a deploy preview / branch deploy (CONTEXT), so production serves only
// reviewed and published lessons (BRIEF: workstream_lessons, publishing policy).
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { summarize } from "../../netlify/lib/paid_summary.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const ls = (d) => (fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith(".json")).sort() : []);
export function publishDrafts(e = process.env) { return e.PUBLISH_DRAFTS === "true" || ["deploy-preview", "branch-deploy"].includes(e.CONTEXT || ""); }
export function loadFacts() { let F = rd("content/facts/c172s.json"); for (const f of ls("content/facts.d")) for (const x of rd("content/facts.d/" + f)) if (!F.some((y) => y.key === x.key)) F = [...F, x]; return F; }
export function loadGlossary() { let G = rd("content/glossary.json"); for (const f of ls("content/glossary.d")) for (const x of rd("content/glossary.d/" + f)) if (!G.some((y) => y.id === x.id)) G = [...G, x]; return G; }
export function loadLessons() { const out = []; for (const t of ["engineer", "pilot"]) for (const f of ls(`content/c172/lessons/${t}`)) out.push(rd(`content/c172/lessons/${t}/${f}`)); return out; }
export function loadParts() { return ls("content/c172/parts").map((f) => rd("content/c172/parts/" + f)); }
// free = the first lesson of each unit (module), by catalog order
export function freeLessonIds() { const s = new Set(); for (const t of ["engineer", "pilot"]) { const seen = new Set(); for (const c of rd(`content/catalog/${t}.json`)) if (!seen.has(c.module)) { seen.add(c.module); s.add(c.id); } } return s; }
export const visible = (doc, drafts) => doc.status === "published" || doc.status === "reviewed" || (drafts && (doc.status === "draft" || doc.status === "needs_review"));
export function build(e = process.env) {
  const drafts = publishDrafts(e), facts = loadFacts(), free = freeLessonIds();
  const lessons = {}, parts = {};
  for (const L of loadLessons()) if (visible(L, drafts)) lessons[L.id] = { ...L, free: free.has(L.id) };
  for (const P of loadParts()) if (visible(P, drafts) || drafts) parts[P.id] = P;
  const legacy = fs.existsSync(path.join(ROOT, "build/paid/legacy.json")) ? rd("build/paid/legacy.json") : { sections: [2, 3], hand: {} };
  const out = { generated: new Date().toISOString(), publish_drafts: drafts, lessons, parts, legacy: { sections: legacy.sections, hand: legacy.hand, en: legacy.en || {} },
    facts: Object.fromEntries(facts.map((f) => [f.key, { value: f.value, unit: f.unit, status: f.status, source_id: f.source_id }])),
    glossary: Object.fromEntries(loadGlossary().map((g) => [g.id, { ar: g.ar, en: g.en, status: g.status }])) };
  fs.mkdirSync(path.join(ROOT, "build/paid"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "build/paid/content.json"), JSON.stringify(out));
  fs.writeFileSync(path.join(ROOT, "build/paid/ready.json"), JSON.stringify(summarize(out)));   // counts only, read by checkout and /api/sections (R080)
  return { lessons: Object.keys(lessons).length, parts: Object.keys(parts).length, legacy: Object.keys(out.legacy.hand || {}).length, drafts };
}
if (import.meta.url === `file://${process.argv[1]}`) console.log("paid content:", JSON.stringify(build()));
