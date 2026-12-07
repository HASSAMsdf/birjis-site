// The Cessna 172 lessons as the private review copy would carry them (C7_INLINE.lessons, 186j / 186l), built from content/ for the
// tests only: it lives in tests/, is handed to the page by the test after load, and never enters src/ or any dist copy.
// Same maps as tools/pages/paid.mjs (facts.d and glossary.d entries never override the base files) and the /api/lesson/1/<id> answer.
// usage: const FIX = require('./lib/c7fixture.cjs')(['E001', 'P048']);   // no ids: all 200
const fs = require('fs'), path = require('path');
const ROOT = path.dirname(path.dirname(__dirname));
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const ls = (d) => fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.json')).sort() : [];
// English (the *_en siblings, CLAUDE.md): enFill(doc) gives a lesson / card every English text it does not have yet, synthetic and marked
// as such ("Synthetic English …", its {{fact:}} tokens kept, list items lettered so quiz choices differ), so the English tests run before
// the translations land and use the real English once a file has it; enStrip(doc) removes every English text (a lesson "not translated").
// enHas(doc): the file carries real English (any *_en other than the catalog's title_en / name_en).
const AR = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/, SKIP = new Set(['needs_review', 'reviewed_by', 'note', 'sources', '_comment', 'title_ar', 'name_ar']);
const enKey = (k) => (k.endsWith('_ar') ? k.slice(0, -3) + '_en' : k + '_en');
const synth = (ar, i) => ['Synthetic English', i == null ? '' : 'ABCDEFGHIJKLMNOP'[i % 16], ...(String(ar).match(/\{\{fact:[^}]+\}\}/g) || [])].filter(Boolean).join(' ') + '.';
function enFill(doc) { const o = JSON.parse(JSON.stringify(doc)), walk = (x) => { if (Array.isArray(x)) return x.forEach(walk); if (!x || typeof x !== 'object') return;
  for (const k of Object.keys(x)) { if (SKIP.has(k) || k.endsWith('_en')) continue; const v = x[k], e = x[enKey(k)];
    if (typeof v === 'string' && AR.test(v)) { if (typeof e !== 'string' || !e.trim()) x[enKey(k)] = synth(v); }
    else if (Array.isArray(v) && v.length && v.every((y) => typeof y === 'string') && v.some((y) => AR.test(y))) { if (!Array.isArray(e) || e.length !== v.length) x[enKey(k)] = v.map((y, i) => synth(y, i)); }
    else walk(v); } }; walk(o); return o; }
function enStrip(doc) { const o = JSON.parse(JSON.stringify(doc)), walk = (x) => { if (Array.isArray(x)) return x.forEach(walk); if (!x || typeof x !== 'object') return;
  for (const k of Object.keys(x)) { if (k.endsWith('_en') && k !== 'title_en' && k !== 'name_en') delete x[k]; else walk(x[k]); } }; walk(o); return o; }
const enHas = (doc) => JSON.stringify(enStrip(doc)) !== JSON.stringify(doc);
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
Object.assign(module.exports, { enFill, enStrip, enHas, synth });
