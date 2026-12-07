// The Cessna 172 lessons as the private review copy would carry them (C7_INLINE.lessons, 186j / 186l), built from content/ for the
// tests only: it lives in tests/, is handed to the page by the test after load, and never enters src/ or any dist copy.
// Same maps as tools/pages/paid.mjs (facts.d and glossary.d entries never override the base files) and the /api/lesson/1/<id> answer.
// usage: const FIX = require('./lib/c7fixture.cjs')(['E001', 'P048']);   // no ids: all 200
const fs = require('fs'), path = require('path');
const ROOT = path.dirname(path.dirname(__dirname));
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const ls = (d) => fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.json')).sort() : [];
module.exports = function c7fixture(ids) {
  let F = rd('content/facts/c172s.json'); for (const f of ls('content/facts.d')) for (const x of rd('content/facts.d/' + f)) if (!F.some((y) => y.key === x.key)) F = [...F, x];
  let G = rd('content/glossary.json'); for (const f of ls('content/glossary.d')) for (const x of rd('content/glossary.d/' + f)) if (!G.some((y) => y.id === x.id)) G = [...G, x];
  const want = ids && ids.length ? new Set(ids) : null, lessons = {};
  for (const t of ['engineer', 'pilot']) for (const f of ls(`content/c172/lessons/${t}`)) { const L = rd(`content/c172/lessons/${t}/${f}`); if (!want || want.has(L.id)) lessons[L.id] = L; }
  return {
    lessons,
    facts: Object.fromEntries(F.map((f) => [f.key, { value: f.value, unit: f.unit, status: f.status, source_id: f.source_id }])),
    glossary: Object.fromEntries(G.map((g) => [g.id, { ar: g.ar, en: g.en, status: g.status }])),
    sources: Object.fromEntries(rd('content/sources.json').map((s) => [s.id, { title: s.title, url: s.url, license: s.license, ...(s.title_en ? { title_en: s.title_en } : {}) }])),
  };
};
