// Paid content, served only to a signed-in user with a live entitlement for that section (or an admin):
//   GET /api/lesson/:section/:id     a lesson body (+ the facts, glossary terms and sources it uses). No lesson is free (config/access.json free_lessons:
//                                    false, the owner's decision); with true, the first of each unit needs no entitlement (paid.mjs sets L.free).
//   GET /api/part/:section/:id       a detailed part card
//   GET /api/legacy/lesson/:book/:i   the text of a library lesson (tools/pages/legacy_split.mjs): the code of any section opens it, the Cessna's too
//                                    (the owner's decision, 2026-12-23)
//   GET /api/legacy/part/:ac/:id     the detail of an airliner sub-part (description, components, fasteners, inspection points; legacy_split.mjs):
//                                    the section of that aircraft (b737 → 2, a380 / b747 → 3, content/sections.json), on an aircraft the
//                                    part shows on (its `only`), for an entitled user or an admin
//   GET /api/cockpit/1               the texts of the Cessna cockpit's subscriber modes (checklist steps, simulation and failure explanations,
//                                    content/c172/cockpit-modes.json): section 1 or an admin, no free variant
// The data comes from build/paid/content.json, bundled INTO this function at build time (tools/pages/paid.mjs), never published as a file.
import { bindDeploy as C_bind } from "../lib/commerce.mjs";
import { json as j0, currentUser, isAdmin, isActive } from "../lib/acct.mjs"; import { hasEntitlement, migrateLegacy } from "../lib/commerce.mjs";
import BUNDLE from "../../build/paid/content.json" with { type: "json" };
export const config = { path: ["/api/lesson/*", "/api/part/*", "/api/legacy/*", "/api/cockpit/*"], rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] } };
const json = (s, o) => j0(s, o, { "cache-control": "private, no-store" });
const paid = () => globalThis.__BIRJIS_TEST_PAID || BUNDLE;
// the section that sells each airliner (= content/sections.json "aircraft", the page's AC_SEC); a sub-part is read on one aircraft
const LP_SEC = { b737: 2, a380: 3, b747: 3 };
// the sections that open a library lesson: 2 and 3, which it was sold with, and 1 (the Cessna, the only aircraft shown)
const libSecs = (P) => [...new Set([1, ...(P.legacy?.sections || [2, 3])])];
const onlyHas = (o, ac) => !o || (Array.isArray(o) ? o.includes(ac) : o === ac);   // = jbOnlyHas in the page (src/js/002-p2g.js)
const own = (o, k) => !!o && typeof o === "object" && Object.prototype.hasOwnProperty.call(o, k);
// the sources a lesson cites ({title, url, license} by id, the public content/sources.json): only the ids in its own sources list
function sourcesOf(L, P) { const S = P.sources || {}, out = {}; for (const s of Array.isArray(L.sources) ? L.sources : []) { const id = s && s.id; if (typeof id === "string" && Object.prototype.hasOwnProperty.call(S, id)) out[id] = S[id]; } return out; }
function factsOf(doc, P) { const out = {}; for (const m of JSON.stringify(doc).matchAll(/\{\{fact:([^}]+)\}\}/g)) if (P.facts[m[1]]) out[m[1]] = P.facts[m[1]]; return out; }
async function allowed(req, sec) {
  const u = await currentUser(req); if (!u) return { code: 401 };
  if (isAdmin(u)) return { u };
  try { await migrateLegacy(u); } catch {}
  if (await hasEntitlement(u.id, sec)) return { u };
  if ((sec === 2 || sec === 3) && isActive(u)) return { u };   // a monthly subscriber not yet migrated keeps the airliner library (never while payments are off: isActive is then false)
  return { code: 402 };
}
export default async (req, context) => {
  try {
    C_bind(context); const lg = new URL(req.url).pathname.match(/^\/api\/legacy\/lesson\/([a-z0-9]{1,12})\/(\d{1,3})$/);
    if (lg) { if (req.method !== "GET") return json(405, { error: "method" }); const P = paid(), L = P.legacy?.hand?.[`${lg[1]}:${lg[2]}`]; if (!L) return json(404, { error: "not_found" });
      if (!(await anyOf(req, libSecs(P)))) { const u = await currentUser(req); return json(u ? 402 : 401, { error: u ? "subscribers_only" : "signin", sections: libSecs(P) }); }
      return json(200, { lesson: L, en: P.legacy.en?.[`${lg[1]}:${lg[2]}`] || {} }); }   // en: the lesson's English translations (left the page's dictionary)
    const lq = new URL(req.url).pathname.match(/^\/api\/legacy\/part\/(b737|a380|b747)\/([a-z0-9_]{1,60})$/);
    if (lq) { if (req.method !== "GET") return json(405, { error: "method" }); const P = paid(), [, ac, id] = lq, D = own(P.legacy?.parts, id) ? P.legacy.parts[id] : null;
      if (!D || !onlyHas(D.only, ac)) return json(404, { error: "not_found" });
      const a = await allowed(req, LP_SEC[ac]); if (a.code === 401) return json(401, { error: "signin" }); if (a.code === 402) return json(402, { error: "subscribers_only", section: LP_SEC[ac] });
      return json(200, { part: { sum: D.sum, comps: D.comps, fast: D.fast, insp: D.insp }, en: own(P.legacy.parts_en, id) ? P.legacy.parts_en[id] : {} }); }
    const ck = new URL(req.url).pathname.match(/^\/api\/cockpit\/(\d)$/);
    if (ck) { if (req.method !== "GET") return json(405, { error: "method" }); const M = ck[1] === "1" ? paid().cockpit_modes : null; if (!M) return json(404, { error: "not_found" });
      const a = await allowed(req, 1); if (a.code === 401) return json(401, { error: "signin" }); if (a.code === 402) return json(402, { error: "subscribers_only", section: 1 });
      return json(200, { modes: M, facts: factsOf(M, paid()) }); }
    const m = new URL(req.url).pathname.match(/^\/api\/(lesson|part)\/(\d)\/([A-Za-z0-9_\-]{1,80})$/); if (!m || req.method !== "GET") return json(404, { error: "not_found" });
    const [, kind, s, id] = m, sec = Number(s), P = paid();
    if (kind === "lesson") {
      const L = sec === 1 && own(P.lessons, id) ? P.lessons[id] : null; if (!L || typeof L !== "object") return json(404, { error: "not_found" });   // own key only: an inherited name (__proto__, constructor) is 404
      if (!L.free) { const a = await allowed(req, sec); if (a.code === 401) return json(401, { error: "signin" }); if (a.code === 402) return json(402, { error: "subscribers_only", section: sec }); }
      const terms = Object.fromEntries((L.key_terms || []).filter((t) => P.glossary?.[t]).map((t) => [t, P.glossary[t]]));
      return json(200, { lesson: L, facts: factsOf(L, P), glossary: terms, sources: sourcesOf(L, P), draft: L.status === "draft" });
    }
    if (sec !== 1) return json(404, { error: "not_found" });
    const p = own(P.parts, id) ? P.parts[id] : null; if (!p || typeof p !== "object") return json(404, { error: "not_found" });
    const a = await allowed(req, 1); if (a.code === 401) return json(401, { error: "signin" }); if (a.code === 402) return json(402, { error: "subscribers_only", section: 1 });
    return json(200, { part: p, facts: factsOf(p, P) });
  } catch (e) { console.error("content", e?.message); return json(500, { error: "server" }); }
};
// a library lesson opens with any of its sections (libSecs)
async function anyOf(req, secs) { for (const s of secs || []) if ((await allowed(req, s)).u) return true; return false; }
