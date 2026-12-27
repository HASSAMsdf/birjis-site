// The paid English of the Cessna content as leak probes (tests/security_test.mjs, tests/review_book_test.js; not a test by itself).
// CLAUDE.md: every *_en is paid or public exactly like its Arabic. The paid English is every *_en text of a lesson (objectives_en, the
// body's text_en / heading_en / items_en / title_en / caption_en / label_en / q_en / a_en, the quiz's q_en / choices_en / explain_en; not
// summary_en: its Arabic is public, the lead and description of a published lesson's page), of a part card's paid sections (description_en, location_en, inspection_en, pilot_notes_en; function_en is public, the
// viewer's data) and of the cockpit's subscriber modes (content/c172/cockpit-modes.json: phase_en, step_en, sim_intro_en, …, effect_en).
// Each text is cut at its {{fact:…}} tokens and at its sentence ends; a piece of 30+ characters is a probe unless it is public anyway (a
// part's function, a cockpit hotspot's card, a catalog title or a glossary term) or the app's own English already says it (the English
// layer of the airliner app, ILDATA in src/js/138: «There is no difference between them» answers an airliner quiz too, and the Claude
// copies keep that library). The probes say which *_en key they came from (kind), so a test can show that every kind is probed.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { probeHits, coded } = require('./leak.cjs');
const ROOT = path.resolve(__dirname, '../..'), rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const ls = (d) => (fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.json')).sort() : []);
const MIN = 30;
// the free lessons (none: config/access.json free_lessons false; with true the first of each module, catalog order): open to every visitor,
// so their English is not a probe where free lessons are public
function freeLessons() { const s = new Set(); if (rd('config/access.json').free_lessons !== true) return s; for (const t of ['engineer', 'pilot']) { const seen = new Set(); for (const c of rd(`content/catalog/${t}.json`)) if (!seen.has(c.module)) { seen.add(c.module); s.add(c.id); } } return s; }
// what every visitor may read: the parts' functions (English too), the cockpit hotspot cards, the catalog titles, the glossary
function publicText() {
  const a = [JSON.stringify(rd('content/c172/cockpit.json')), JSON.stringify(rd('content/catalog/engineer.json')), JSON.stringify(rd('content/catalog/pilot.json')), JSON.stringify(rd('content/catalog/parts.json'))];
  for (const f of ls('content/c172/parts')) { const P = rd('content/c172/parts/' + f); a.push(P.function_ar || '', P.function_en || ''); }
  if (fs.existsSync(path.join(ROOT, 'content/glossary.json'))) a.push(JSON.stringify(rd('content/glossary.json')));
  for (const f of ls('content/glossary.d')) a.push(JSON.stringify(rd('content/glossary.d/' + f)));
  // the lessons' labs are the page's own code (CLAUDE.md: the interactive code stays in the page), and some of their English captions
  // say what a heading of the lesson says («Power, then attitude, then configuration»)
  for (const f of fs.readdirSync(path.join(ROOT, 'src/js')).filter((x) => /^186k\d-x_c172_labs/.test(x))) a.push(fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8'));
  // the app's English layer as the source has it (before legacy_split moves the paid airliner translations out of the site page)
  const im = fs.readFileSync(path.join(ROOT, 'src/js/138-x_fly_gate~i18n.js'), 'utf8').match(/const ILDATA=\{n:(\d+),z:"([A-Za-z0-9+\/=]+)"\}/);
  if (im) { const d = JSON.parse(zlib.inflateRawSync(Buffer.from(im[2], 'base64')).toString('utf8')); a.push(Object.values(d.d || {}).join('\n'), JSON.stringify(d.p || {})); }
  return a;
}
const pieces = (t) => String(t).split(/\{\{[^}]+\}\}/).flatMap((x) => x.split(/[.\n;:!?]\s/)).map((x) => x.replace(/[.;:!?]+$/, '').trim()).filter((x) => x.length >= MIN);
// every *_en string under o (a string or a list of strings), with its key; title_en / name_en of the document itself are the catalog's,
// function_en the viewer's and summary_en a published lesson page's (public)
function enTexts(o, out = [], key = '', top = true) {
  if (typeof o === 'string') { if (key.endsWith('_en')) out.push([key, o]); }
  else if (Array.isArray(o)) o.forEach((x) => enTexts(x, out, key, false));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (top && (k === 'title_en' || k === 'name_en' || k === 'function_en' || k === 'summary_en')) continue; enTexts(v, out, k.endsWith('_en') ? k : key && key.endsWith('_en') ? key : k, false); }
  return out;
}
// opts.free: also probe the free lessons (a copy that carries no lesson text at all, dist/app); default: the paid lessons only
module.exports = function enProbes(opts = {}) {
  const free = freeLessons(), out = [];
  const add = (where, list) => { for (const [kind, t] of list) for (const p of pieces(t)) out.push([where, kind, p]); };
  for (const t of ['engineer', 'pilot']) for (const f of ls(`content/c172/lessons/${t}`)) { const L = rd(`content/c172/lessons/${t}/${f}`); if (!opts.free && free.has(L.id)) continue; add(L.id, enTexts(L)); }
  for (const f of ls('content/c172/parts')) { const P = rd('content/c172/parts/' + f); add('part ' + P.id, enTexts(P)); }
  if (fs.existsSync(path.join(ROOT, 'content/c172/cockpit-modes.json'))) add('cockpit modes', enTexts(rd('content/c172/cockpit-modes.json')));
  const seen = new Set(), uniq = out.filter(([, , p]) => !coded(p) && (seen.has(p) ? false : (seen.add(p), true)));
  const pub = new Set(probeHits(publicText(), uniq.map((x) => x[2]), MIN).map(([pi]) => pi)), probes = uniq.filter((x, i) => !pub.has(i));
  return { probes, kinds: [...new Set(probes.map((x) => x[1]))].sort() };
};
module.exports.pieces = pieces;
