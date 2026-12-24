// The labs of the 200 Cessna 172 lessons (src/js/186k1-186k5, docs/C172-LABS.md; 186l gives every lesson stub its lab):
//  1. the files: listed in src/manifest.txt after the Cessna data (186h) and cockpit (186k), before the Cessna books (186l); each a
//     classic ES2018 script (acorn) whose top level only runs expressions (no global declaration); no fetch, XMLHttpRequest, document,
//     timers, requestAnimationFrame, storage, events, innerHTML, eval or new Function anywhere; no <script, </script, <!--, import(, review
//     markers, the review payload's name or a paid field key (tests/lib/leak.cjs); no brand name and no product-designator fact
//     (engine.model, prop.model, cockpit.audio_panel); no direct C7D.facts read outside the kit
//  2. run in a vm with nothing but a window: they load without the app (nothing runs at load but tables), and the only globals they
//     write are window.C7LK, C7LAB, C7LAB_EN and C7LAB_MAP; the map holds the 200 catalog ids, each naming a lab with both alt texts,
//     and every lab is used
//  3. the owner's private review copy's app (dist/review/atlas.html, every Cessna lesson "inline"), one browser: each of the 200 lessons
//     opens with its lab (the canvas, LRN.cv on it, its aria-label the Arabic alt, one slider per ctl, readouts as the lab gives them,
//     only lab keys, labels without HTML characters, the contract's control counts, playing never changes what an input refreshes), draws 40 frames at its own size and at a phone size
//     (non-blank both, the worst frame time reported and capped), the real lrnLoop advances it while it plays, no lab reads a fact that is
//     not verified, then in English: no Arabic letter drawn on its canvas or left in its controls and readouts, and nothing the labs
//     show joins IL.miss. No console or page error. The review copy is local only (never deployed): tools/pages/review_book.mjs builds it.
// usage: node tests/c172_labs_test.js   (after npm run build && node tools/pages/review_book.mjs; npm run test:labs does both of the last)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), vm = require('vm'), { pathToFileURL } = require('url');
const acorn = require('acorn'), LEAK = require('./lib/leak.cjs');
const ROOT = path.dirname(__dirname), APP = ROOT + '/dist/review/atlas.html';
const fails = []; let n = 0; const ok = (c, what) => { n++; if (!c) { fails.push(what); console.log('FAIL', what); } };
const t0 = Date.now();
const MAX_MEAN_MS = 16, MAX_FRAME_MS = 120;   // a lesson's mean step+draw at its own size, and its worst single frame (the labs were built for < 2 ms)

// ---- 1. the files
const man = fs.readFileSync(ROOT + '/src/manifest.txt', 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const FILES = man.filter((l) => /^js\/186k\d-x_c172_labs/.test(l));
{ const at = (f) => man.indexOf(f), first = at(FILES[0]);
  ok(FILES.length === 5 && FILES.every((f, i) => at(f) === first + i) && at('js/186h-x_c172_data.gen.js') < first && at('js/186k-x_c172_cockpit.js') === first - 1 && at('js/186l-x_c172_lessons.js') === first + 5,
    'the five lab files are listed together after 186h and 186k, right before 186l ' + JSON.stringify(FILES)); }
const SRC = Object.fromEntries(FILES.map((f) => [f, fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')]));
const BAD_NAMES = new Set(['fetch', 'XMLHttpRequest', 'document', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage', 'sessionStorage',
  'indexedDB', 'addEventListener', 'innerHTML', 'outerHTML', 'insertAdjacentHTML', 'eval', 'importScripts', 'Worker', 'WebSocket', 'navigator', 'location']);
const FORBID = [[/<script/i, '<script'], [/<\/script/i, '</script'], [/<!--/, '<!--'], [/^\s*-->/m, 'a line starting -->'], [/\bimport\s*\(/, 'import('],
  [/نسخة المراجعة/, '«نسخة المراجعة»'], [/href="atlas\.html"/, 'href="atlas.html"'], [/index\.html#E/, 'index.html#E'], [/#part-/, '#part-'],
  [/Cessna|Textron|Lycoming|Garmin|McCauley|Boeing|Airbus|Bendix|Continental|لايكومنغ|غارمن|بوينغ|إيرباص|تكسترون/, 'a brand name'],
  [/["'](engine\.model|prop\.model|cockpit\.audio_panel)["']/, 'a product-designator fact']];
for (const [f, src] of Object.entries(SRC)) {
  let ast = null, perr = ''; try { ast = acorn.parse(src, { ecmaVersion: 2018, sourceType: 'script' }); } catch (e) { perr = e.message; }
  ok(!!ast, `${f}: parses as a classic ES2018 script ${perr}`); if (!ast) continue;
  ok(ast.body.every((s) => s.type === 'ExpressionStatement'), `${f}: its top level only runs expressions (no var, let, const, function or class there: nothing joins the page's globals by itself)`);
  const names = new Set(), newFn = []; (function walk(nd) { if (!nd || typeof nd.type !== 'string') return;
    if (nd.type === 'Identifier' && BAD_NAMES.has(nd.name)) names.add(nd.name);
    if (nd.type === 'NewExpression' && nd.callee.type === 'Identifier' && nd.callee.name === 'Function') newFn.push(nd.start);
    for (const k of Object.keys(nd)) { const v = nd[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } })(ast);
  ok(!names.size && !newFn.length, `${f}: no DOM, network, timer, storage, event or eval name in its code ${[...names].join(' ')}${newFn.length ? ' new Function' : ''}`);
  const bad = FORBID.filter(([re]) => re.test(src)).map(([, w]) => w), trips = LEAK.tripHits(src);
  ok(!bad.length && !trips.length, `${f}: no forbidden string (</script <script <!-- --> import( review markers, review payload, paid field, brand, product designator) ${[...bad, ...trips].join(' | ')}`);
  if (!/186k1-/.test(f)) ok(!/\bC7D\s*\.\s*facts\b/.test(src), `${f}: reads facts through the kit only (no C7D.facts)`);
  // English pairs are registered at load (the books merge window.C7LAB_EN once): a pair helper with an Arabic literal two functions deep
  // (a factory or a file-level sub-factory is one deep, IIFE wrappers not counted; its ro, draw, step and their helpers are two) runs too late
  const late = []; (function walk(nd, d, up) { if (!nd || typeof nd.type !== 'string') return;
    const dd = /Function/.test(nd.type) && !(up && up.type === 'CallExpression' && up.callee === nd) ? d + 1 : d;
    if (nd.type === 'CallExpression' && dd >= 2) { const c = nd.callee, nm = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? '.' + c.property.name : '';
      if (/^(T|TT|JP|J|a|\.en)$/.test(nm) && /[ء-ي]/.test(src.slice(nd.start, nd.end))) late.push(src.slice(0, nd.start).split('\n').length + ' ' + src.slice(nd.start, nd.start + 30)); }
    for (const k of Object.keys(nd)) { const v = nd[k]; if (Array.isArray(v)) v.forEach((x) => walk(x, dd, nd)); else if (v && typeof v.type === 'string') walk(v, dd, nd); } })(ast, 0, null);
  ok(!late.length, `${f}: registers its English pairs at load, none from inside a readout, a frame or their helpers ${late.slice(0, 5).join(' | ')}`);
}
// the labs ship in the public page: no run of 5 Arabic words in a lab text (a label, a readout, a formula line, a description) is a run
// of the paid Cessna text (lesson bodies, objectives, quizzes, the detailed part cards, the cockpit's subscriber modes), unless the
// same run is public anyway (the catalog, cockpit.json, the glossary, the app's other sources)
{ const NG = 5, rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
  const norm = (t) => String(t || '').replace(/\{\{[^}]*\}\}/g, ' | ').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const grams = (t) => { const o = []; for (const seg of norm(t).split(/[^ء-ي\s]+/)) { const w = seg.split(/\s+/).filter(Boolean); for (let i = 0; i + NG <= w.length; i++) o.push(w.slice(i, i + NG).join(' ')); } return o; };
  const walk = (o, f) => { if (typeof o === 'string') f(o); else if (Array.isArray(o)) o.forEach((x) => walk(x, f)); else if (o && typeof o === 'object') Object.values(o).forEach((x) => walk(x, f)); };
  const paid = new Map(), pub = new Set(), add = (t, lab) => { for (const g of grams(t)) if (!paid.has(g)) paid.set(g, lab); };
  for (const tr of ['engineer', 'pilot']) for (const f of fs.readdirSync(ROOT + '/content/c172/lessons/' + tr)) { if (!f.endsWith('.json')) continue; const L = rd(`content/c172/lessons/${tr}/${f}`);
    walk({ o: L.objectives_ar, s: L.summary_ar, b: L.body, q: L.quiz, n: L.needs_review }, (t) => add(t, L.id)); }
  for (const f of fs.readdirSync(ROOT + '/content/c172/parts')) { if (!f.endsWith('.json')) continue; const P = rd('content/c172/parts/' + f);
    for (const k of ['description_ar', 'location_ar', 'inspection_ar', 'pilot_notes_ar', 'inspection_points_ar']) walk(P[k], (t) => add(t, P.id)); }
  walk(rd('content/c172/cockpit-modes.json'), (t) => add(t, 'cockpit modes'));
  const js = (d) => fs.readdirSync(ROOT + '/' + d).filter((f) => f.endsWith('.json')).map((f) => d + '/' + f);
  for (const f of [...js('content/catalog'), 'content/c172/cockpit.json', 'content/glossary.json', ...(fs.existsSync(ROOT + '/content/glossary.d') ? js('content/glossary.d') : [])]) walk(rd(f), (t) => grams(t).forEach((g) => pub.add(g)));
  for (const f of fs.readdirSync(ROOT + '/src/js')) if (f.endsWith('.js') && !/^186k\d-/.test(f)) grams(fs.readFileSync(ROOT + '/src/js/' + f, 'utf8')).forEach((g) => pub.add(g));
  const hits = [];
  for (const [f, src] of Object.entries(SRC)) { let ast; try { ast = acorn.parse(src, { ecmaVersion: 2018 }); } catch (e) { continue; }
    (function each(nd) { if (!nd || typeof nd.type !== 'string') return; const t = nd.type === 'Literal' && typeof nd.value === 'string' ? nd.value : nd.type === 'TemplateElement' ? nd.value.cooked || '' : null;
      if (t) for (const g of grams(t)) if (paid.has(g) && !pub.has(g)) hits.push(`${f.replace(/^js\//, '').slice(0, 6)} ${paid.get(g)} «${g}»`);
      for (const k of Object.keys(nd)) { const v = nd[k]; if (Array.isArray(v)) v.forEach(each); else if (v && typeof v.type === 'string') each(v); } })(ast); }
  ok(paid.size > 50000 && !hits.length, `no run of ${NG} words in a lab text is a run of the paid Cessna text (${paid.size} runs) ${hits.slice(0, 6).join(' | ')}`); }

// ---- 2. in a vm with nothing but a window
const writes = new Set(); let LABS = {}, MAP = {};
{ const ctx = vm.createContext({}); const win = new Proxy(ctx, { set(t, k, v) { writes.add(String(k)); t[k] = v; return true; }, defineProperty(t, k, d) { writes.add(String(k)); return Reflect.defineProperty(t, k, d); } });
  ctx.window = win; const before = new Set(Object.getOwnPropertyNames(ctx)); let err = '';
  try { for (const f of FILES) vm.runInContext(SRC[f], ctx, { filename: f }); } catch (e) { err = String(e).slice(0, 200); }
  const added = Object.getOwnPropertyNames(ctx).filter((k) => !before.has(k));
  ok(!err, `the lab files load in a vm without the app (nothing runs at load but tables) ${err}`);
  ok([...writes].every((k) => ['C7LK', 'C7LAB', 'C7LAB_EN', 'C7LAB_MAP'].includes(k)) && added.every((k) => ['C7LK', 'C7LAB', 'C7LAB_EN', 'C7LAB_MAP'].includes(k)) && writes.size === 4,
    `the only globals they write are window.C7LK, C7LAB, C7LAB_EN and C7LAB_MAP ${JSON.stringify([...writes, ...added])}`);
  LABS = ctx.C7LAB || {}; MAP = ctx.C7LAB_MAP || {}; }
{ const CAT = ['engineer', 'pilot'].flatMap((t) => JSON.parse(fs.readFileSync(`${ROOT}/content/catalog/${t}.json`, 'utf8')).slice(0, 100).map((c) => c.id));   // the lessons of the brief; a lesson of an expansion has its motion in the lab's place (validate-content.mjs)
  const ids = Object.keys(MAP), AR = /[ء-ي]/;
  ok(ids.length === 200 && JSON.stringify(ids) === JSON.stringify(CAT), `the map holds the brief's 200 lessons in catalog order (${ids.length})`);
  const bad = ids.filter((id) => { const m = MAP[id]; return !m || typeof LABS[m.lab] !== 'function' || !m.params || typeof m.params !== 'object' || !AR.test(m.alt_ar || '') || AR.test(m.alt_en || 'ا') || !/[A-Za-z]/.test(m.alt_en) || /[<>&"]/.test(m.alt_ar + m.alt_en); });
  ok(!bad.length, `every map entry names a defined lab, has params and both alt texts (Arabic / English, no HTML characters) ${bad.join(' ')}`);
  const used = new Set(ids.map((id) => MAP[id].lab)), labs = Object.keys(LABS);
  ok(labs.length === 40 && labs.every((l) => used.has(l)), `40 labs, each used by at least one lesson (${labs.length} labs, ${used.size} used)`); }
// facts that fall away: a lab must never fall back to the aircraft's own number (C172-LABS.md §3).
// (a) in the code, no kit read (K.num/rng/fact/ft, fv, or a variable set straight from one) falls back, through || or ?:, to a literal
//     equal to a verified fact value (5 or more; 100 is the relative scale)
// (b) run with every fact unverified and again with every fact changed: a fact's value with its unit that is drawn only in the first
//     run comes from a literal fallback
{ const ctx0 = vm.createContext({}); ctx0.window = ctx0; vm.runInContext(fs.readFileSync(ROOT + '/src/js/186h-x_c172_data.gen.js', 'utf8'), ctx0);
  const GENERAL = /^(ex|unit|temp|conv|mic|sg|water|heat|phak|awh|aim|awos|metar|altex|airspace)\.|\.ex_/;   // a worked example of a handbook (ex., .ex_), a unit, water itself, the weather or the airspace is not the aircraft's number (400 lb of effort on the book's ramp and 400 px of a drawing are strangers)
  const FACTS = ctx0.C7D.facts, FV = new Set(), vals = (f) => (typeof f.value === 'number' ? [f.value] : String(f.value).match(/\d+(?:\.\d+)?/g) || []).map(Number);
  for (const [k, f] of Object.entries(FACTS)) if (f.status === 'verified' && !GENERAL.test(k)) vals(f).forEach((v) => FV.add(v));
  const ACC = /^(K\.(num|rng|fact|ft|unit)|fv|bagR)$/, bad = [];
  const nm = (n) => n.type === 'Identifier' ? n.name : n.type === 'MemberExpression' && !n.computed ? nm(n.object) + '.' + n.property.name : '';
  const kids = (x, fn) => { for (const k in x) { if (k === 'loc') continue; const v = x[k]; if (Array.isArray(v)) v.forEach(fn); else if (v && typeof v.type === 'string') fn(v); } };
  for (const f of FILES) { const src = SRC[f]; let ast; try { ast = acorn.parse(src, { ecmaVersion: 2018 }); } catch (e) { continue; }
    const isAcc = (n) => n && n.type === 'CallExpression' && ACC.test(nm(n.callee)), fvar = new Set();
    (function w(x) { if (!x || typeof x.type !== 'string') return; if (x.type === 'VariableDeclarator' && x.id.type === 'Identifier' && x.init && (isAcc(x.init) || (x.init.type === 'ConditionalExpression' && (isAcc(x.init.consequent) || isAcc(x.init.test))))) fvar.add(x.id.name); kids(x, w); })(ast);
    const num = (n) => n && n.type === 'Literal' && typeof n.value === 'number' ? n.value : null;
    (function w(x, sh) { if (!x || typeof x.type !== 'string') return;
      if (/Function/.test(x.type)) sh = new Set([...sh, ...x.params.filter((q) => q.type === 'Identifier').map((q) => q.name)]);
      const isF = (n) => isAcc(n) || (n.type === 'Identifier' && fvar.has(n.name) && !sh.has(n.name)) || (n.type === 'MemberExpression' && n.object.type === 'Identifier' && fvar.has(n.object.name) && !sh.has(n.object.name));
      const tv = (t) => t && (isF(t) || ((t.type === 'BinaryExpression' || t.type === 'LogicalExpression') && (tv(t.left) || tv(t.right))));
      let n = null; if (x.type === 'LogicalExpression' && x.operator === '||' && isF(x.left)) n = num(x.right); if (x.type === 'ConditionalExpression' && tv(x.test)) n = num(x.alternate);
      if (n != null && n >= 5 && n !== 100 && FV.has(n)) bad.push(`${f.slice(7, 12)} «${src.slice(x.start, x.end).slice(0, 50)}»`);
      kids(x, (c) => w(c, sh)); })(ast, new Set()); }
  ok(!bad.length, `no lab falls back to a literal that is a verified fact value when a fact read comes back empty ${bad.slice(0, 40).join(' | ')}`);
  // (b) the two runs, with a recording canvas
  const run = (mode) => { const out = {}, rec = []; const g = new Proxy({ measureText: (t) => ({ width: String(t).length * 6 }), fillText: (t) => rec.push(String(t)), strokeText: (t) => rec.push(String(t)), getLineDash: () => [],
      createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), createConicGradient: () => ({ addColorStop() {} }), createPattern: () => null, isPointInPath: () => false, getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) },
      { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? () => {} : undefined), set: (t, k, v) => { t[k] = v; return true; } });
    const sb = { Math, Object, Number, String, Array, JSON, isFinite, parseInt, parseFloat, RegExp, Error, Map, Set, Symbol, console, Infinity, NaN, undefined, Path2D: class { moveTo() {} lineTo() {} arc() {} closePath() {} rect() {} bezierCurveTo() {} quadraticCurveTo() {} ellipse() {} arcTo() {} } };
    sb.window = sb; vm.createContext(sb);
    vm.runInContext('function nf(v,d){ if(!isFinite(v)) return "—"; return v.toLocaleString("en-US",{minimumFractionDigits:d||0,maximumFractionDigits:d||0}); } var LF="sans", LM="mono"; function ltx(g,s){ g.fillText(String(s)); }', sb);
    vm.runInContext(fs.readFileSync(ROOT + '/src/js/186h-x_c172_data.gen.js', 'utf8'), sb);
    for (const f of Object.values(sb.C7D.facts)) { if (mode === 'unver') f.status = 'needs_review'; else if (typeof f.value === 'number') f.value = +(f.value * 1.37 + 0.3).toFixed(2); else if (typeof f.value === 'string') f.value = f.value.replace(/\d+(\.\d+)?/g, (m) => String(+(+m * 1.37 + 0.3).toFixed(2))); }
    for (const f of FILES) vm.runInContext(SRC[f], sb, { filename: f });
    const C = { bg: '#fff', panel: '#f4f4f4', ink: '#111', muted: '#666', line: '#ccc', accent: '#06c', power: '#c00', fuel: '#0a0', hyd: '#09a', ctrl: '#a0a', gear: '#aa0', sys: '#555', struct: '#777' };
    for (const id of Object.keys(sb.C7LAB_MAP)) { const m = sb.C7LAB_MAP[id], seen = new Set(), add = (x) => { if (x != null && x !== '') seen.add(String(x).replace(/<\/?bdi>/g, '')); };
      try { const l = sb.C7LAB[m.lab](JSON.parse(JSON.stringify(m.params || {})));
        const fresh = () => { const st = { t: 0 }; (l.ctl || []).forEach((c) => { st[c.k] = c.v; }); (l.tog || []).forEach((t) => { st[t.k] = !!t.v; }); if (l.init) l.init(st); if (l.calc) l.calc(st); return st; };
        const snap = (st) => { (l.ctl || []).forEach((c) => add(c.f ? c.f(st[c.k], st) : '')); (l.ro(st) || []).forEach((r) => { add(r[0]); add(r[1]); });
          for (const [W, H] of [[866, 420], [360, 270]]) { rec.length = 0; for (let i = 0; i < 20; i++) { st.t += 0.05; if (l.step) l.step(st, 0.05, W, H); } l.draw(g, W, H, st, C); rec.forEach(add); } };
        snap(fresh()); (l.ctl || []).forEach((c) => [c.min, c.max].forEach((v) => { const st = fresh(); st[c.k] = v; if (l.onSet) l.onSet(st, c.k); if (l.calc) l.calc(st); snap(st); }));
        (l.tog || []).forEach((t) => { const st = fresh(); st[t.k] = !st[t.k]; if (l.onSet) l.onSet(st, t.k); if (l.calc) l.calc(st); snap(st); });
        (l.pre || []).forEach((p) => { const st = fresh(); Object.assign(st, p.set); if (l.onSet) l.onSet(st, 'pre'); if (l.calc) l.calc(st); snap(st); });
        if (l.act) { const st = fresh(); for (let k = 0; k < 6; k++) { l.act.fn(st); if (l.calc) l.calc(st); snap(st); } }
      } catch (e) { seen.add('ERROR ' + String(e).slice(0, 80)); }
      out[id] = seen; } return out; };
  const U = run('unver'), Pt = run('perturb'), toks = [];
  for (const k of Object.keys(FACTS)) { const f = FACTS[k]; if (f.status !== 'verified' || !f.unit || f.unit === '%' || GENERAL.test(k)) continue;   /* a percentage is the labs' relative scale */ const u = f.unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    vals(f).forEach((v) => { if (v) toks.push({ k, re: new RegExp('(^|[^\\d.,])(' + v.toLocaleString('en-US', { maximumFractionDigits: 2 }).replace(/[.,]/g, '\\$&') + '|' + String(v).replace('.', '\\.') + ')\\s*' + u + '(?![A-Za-z])') }); }); }
  const leak = [], err = [];
  for (const id of Object.keys(U)) { const pt = [...Pt[id]]; for (const x of U[id]) { if (x.startsWith('ERROR')) { err.push(id + ' ' + x); continue; }
    for (const t of toks) if (t.re.test(x) && !pt.some((y) => t.re.test(y))) leak.push(`${id} «${x.slice(0, 40)}» (${t.k})`); } }
  ok(!err.length, `the 200 labs run with every fact unverified and with every fact changed ${err.slice(0, 3).join(' | ')}`);
  ok(!leak.length, `with every fact unverified no lab draws an aircraft value from a literal ${[...new Set(leak)].slice(0, 6).join(' | ')}`); }
// two layouts, drawn in a vm with a recording canvas (each text with its x and anchor, each stroke with its points and width), in Arabic
// and in English (IL.lang, which the kit's K.ltr reads):
// P071 (risk_layers, checklist): the list reads from its start edge, its items anchored right in the right half in Arabic and anchored
//   left in the left half in English (it kept the Arabic layout: right-aligned English, the circles on the right); the S-A-F-E-T-Y ring
//   moves to the other side (the focus plate above it repeats the current item, centred: not a list line)
// E084 (cyl_inspect, plugs): the «Gap» and «Insulator» labels start right of the ground electrode's bar (drawn at it they lost letters
//   under it, «I…ulator»), in both languages, at a desktop size and the lab's own
{ const lay = (lang, id, W, H) => { const tx = [], strokes = []; let cur = [];
    const g = new Proxy({ measureText: (t) => ({ width: String(t).length * 6 }), getLineDash: () => [], createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
      createConicGradient: () => ({ addColorStop() {} }), createPattern: () => null, isPointInPath: () => false, getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
      beginPath() { cur = []; }, moveTo(x, y) { cur.push([x, y]); }, lineTo(x, y) { cur.push([x, y]); }, stroke() { strokes.push({ pts: cur.slice(), w: this.lineWidth }); } },
      { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? () => {} : undefined), set: (t, k, v) => { t[k] = v; return true; } });
    const sb = { Math, Object, Number, String, Array, JSON, isFinite, parseInt, parseFloat, RegExp, Error, Map, Set, Symbol, console, Infinity, NaN, undefined, __tx: tx };
    sb.window = sb; if (lang === 'en') sb.IL = { lang: 'en' }; vm.createContext(sb);
    vm.runInContext('function nf(v,d){ if(!isFinite(v)) return "—"; return v.toLocaleString("en-US",{minimumFractionDigits:d||0,maximumFractionDigits:d||0}); } var LF="sans", LM="mono"; function ltx(g,s,x,y,o){ __tx.push({ s: String(s), x: x, a: o && o.a }); }', sb);
    vm.runInContext(fs.readFileSync(ROOT + '/src/js/186h-x_c172_data.gen.js', 'utf8'), sb); for (const f of FILES) vm.runInContext(SRC[f], sb, { filename: f });
    const m = sb.C7LAB_MAP[id], l = sb.C7LAB[m.lab](JSON.parse(JSON.stringify(m.params || {}))), st = { t: 0 }; (l.ctl || []).forEach((c) => { st[c.k] = c.v; }); (l.tog || []).forEach((t) => { st[t.k] = !!t.v; });
    if (l.init) l.init(st); if (l.calc) l.calc(st); for (let i = 0; i < 10; i++) { st.t += 0.05; if (l.step) l.step(st, 0.05, W, H); } l.draw(g, W, H, st, { bg: '#fff', panel: '#f4f4f4', ink: '#111', muted: '#666', line: '#ccc', accent: '#06c', power: '#c00', fuel: '#0a0', hyd: '#09a', ctrl: '#a0a', gear: '#aa0', sys: '#555', struct: '#777' });
    return { tx, strokes, W }; };
  const IT = ['الأبواب والأحزمة', 'المقاعد مقفلة', 'محدِّد الوقود', 'أدوات التحكم حرة', 'الموازنة للإقلاع', 'القلابات', 'الأجهزة والمحرك', 'الأضواء والترانسبوندر'], RING = ['S', 'A', 'F', 'E', 'T', 'Y'];
  const ck = ['ar', 'en'].map((lang) => { const r = lay(lang, 'P071', 866, 420), it = r.tx.filter((t) => IT.includes(t.s) && t.a), rg = r.tx.filter((t) => RING.includes(t.s));
    return { lang, n: it.length, items: lang === 'ar' ? it.every((t) => t.a === 'right' && t.x > r.W / 2) : it.every((t) => t.a === 'left' && t.x < r.W / 2), ring: rg.length === 6 && rg.every((t) => (lang === 'ar' ? t.x < r.W / 2 : t.x > r.W / 2)), x: it.slice(0, 1).map((t) => Math.round(t.x)) }; });
  ok(ck.every((c) => c.n === 8 && c.items && c.ring), `P071's checklist reads from the right in Arabic and from the left in English (its items anchored to the start edge, the briefing ring on the other side) ${JSON.stringify(ck)}`);
  const pl = []; for (const lang of ['ar', 'en']) for (const [W, H] of [[1146, 520], [866, 420]]) { const r = lay(lang, 'E084', W, H), bars = r.strokes.filter((s) => s.pts.length === 3 && s.w >= 4);
    const right = Math.max(...bars.flatMap((s) => s.pts.map((p) => p[0] + s.w / 2))), lab = r.tx.filter((t) => t.s === 'الفجوة' || t.s === 'العازل');
    pl.push({ lang, W, bars: bars.length, right: Math.round(right), lab: lab.map((t) => [Math.round(t.x), t.a]), ok: bars.length === 2 && lab.length === 2 && lab.every((t) => t.a === 'left' && t.x >= right + 2) }); }
  ok(pl.every((p) => p.ok), `E084: the gap and insulator labels start right of the ground electrode's bar ${JSON.stringify(pl)}`); }
// the formulas under the canvas (eq) in Arabic: a line is a formula (symbols, short variable names: «L = ½·ρ·V²·S·CL») or an Arabic line
// with its English pair; English prose (three or more ordinary English words) would show untranslated in the Arabic lesson
{ const ctx = vm.createContext({}); ctx.window = ctx; const FN = new Set(['sin', 'cos', 'tan', 'asin', 'atan', 'atan2', 'sqrt', 'max', 'min', 'abs', 'log', 'exp']), prose = [];
  try { vm.runInContext(fs.readFileSync(ROOT + '/src/js/186h-x_c172_data.gen.js', 'utf8'), ctx); for (const f of FILES) vm.runInContext(SRC[f], ctx, { filename: f }); } catch (e) { prose.push('load: ' + String(e).slice(0, 120)); }
  const M2 = ctx.C7LAB_MAP || {}, L2 = ctx.C7LAB || {};
  for (const id of Object.keys(M2)) { let l = null; try { l = L2[M2[id].lab](JSON.parse(JSON.stringify(M2[id].params || {}))); } catch (e) { prose.push(id + ' factory: ' + String(e).slice(0, 80)); continue; }
    (l && l.eq || []).forEach((e) => { if (!/[ء-ي]/.test(e) && (String(e).match(/\b[a-z][a-z]{2,}\b/g) || []).filter((w) => !FN.has(w)).length >= 3) prose.push(id + ' «' + e + '»'); }); }
  ok(!prose.length, `every formula line is a formula or Arabic with its English pair (no English prose under an Arabic canvas) ${prose.slice(0, 6).join(' | ')}`);
  // a year fact (verified, no unit, a whole number from 1900 to 2100) reads as a year, with no thousands comma
  const FX = (ctx.C7D && ctx.C7D.facts) || {}, yrs = Object.keys(FX).filter((k) => { const f = FX[k]; return f && f.status === 'verified' && !f.unit && Number.isInteger(f.value) && f.value >= 1900 && f.value <= 2100; });
  const badY = yrs.filter((k) => ctx.C7LK.ft(k) !== String(FX[k].value));
  ok(yrs.length > 0 && !badY.length, `the kit writes the ${yrs.length} year facts as years (no thousands comma) ${badY.map((k) => k + ' ' + ctx.C7LK.ft(k)).join(' ')}`); }

// ---- 3. the review copy's app
(async () => {
  if (!fs.existsSync(APP)) { ok(false, 'dist/review/atlas.html is missing: run node tools/pages/review_book.mjs (npm run test:labs does)'); return finish(); }
  const fresh = fs.statSync(APP).mtimeMs >= fs.statSync(ROOT + '/dist/aircraft-atlas.html').mtimeMs - 1000;
  ok(fresh, 'dist/review/atlas.html is newer than dist/aircraft-atlas.html (else run node tools/pages/review_book.mjs)');
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1000, height: 800 } }), pg = await ctx.newPage(), errs = [];
  try {
    pg.on('pageerror', (e) => errs.push('page error: ' + String(e.stack || e).slice(0, 400)));
    pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
    await pg.route(/^https?:/, (r) => /fonts\.(googleapis|gstatic)\.com/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'text/css', body: '' }) : r.abort());   // no 3D here: the Lessons tab needs none
    await pg.addInitScript(() => {
      // what is really drawn on a lesson canvas: the app's English layer (ilCanvasOn) wraps fillText later and calls this one with its English
      const P = CanvasRenderingContext2D.prototype, f = P.fillText, s = P.strokeText; window.__cvTx = []; window.__cvOn = false;
      const px = (c, t) => { const m = /(\d+(?:\.\d+)?)px/.exec(c.font); if (m && +m[1] < 8.45 && String(t).trim()) window.__cvSmall.add(String(t).slice(0, 30) + ' ' + m[1] + ' px'); };
      window.__cvSmall = new Set();
      P.fillText = function (t, x, y, w) { if (window.__cvOn) { window.__cvTx.push(String(t)); px(this, t); } return f.call(this, t, x, y, w); };
      P.strokeText = function (t, x, y, w) { if (window.__cvOn) window.__cvTx.push(String(t)); return s.call(this, t, x, y, w); };
    });
    await pg.goto(pathToFileURL(APP).href, { waitUntil: 'load' });
    await pg.waitForFunction('typeof setTab==="function"&&typeof c7OpenLesson==="function"&&typeof C7LAB_MAP==="object"', null, { timeout: 60000 }); await pg.waitForTimeout(1000);
    // search, in this copy that shows every lesson: a lab's description finds its lesson, in Arabic and, after a language switch (the index
    // is rebuilt), in English. The website, which shows none of them, leaves the description out (tests/c172_app_test.js)
    { const sr = await pg.evaluate(async () => { setTab('learn'); const o = {}, ids = ['E001', 'P050', 'E100'];
        const hit = (q, id) => (lrnSearch(q) || []).some((e) => LESSONS[e.b][e.i].id === id);
        o.ar = ids.filter((id) => hit(C7LAB_MAP[id].alt_ar, id));
        ilSetLang('en', { save: false }); await new Promise((ok) => setTimeout(ok, 300)); o.en = ids.filter((id) => hit(C7LAB_MAP[id].alt_en, id));
        ilSetLang('ar', { save: false }); await new Promise((ok) => setTimeout(ok, 300)); return o; });
      ok(sr.ar.length === 3 && sr.en.length === 3, 'search finds a shown lesson by its lab description, in Arabic and in English after a language switch ' + JSON.stringify(sr)); }
    await pg.evaluate(() => { setTab('learn'); window.__en0 = new Set(Object.keys(window.C7LAB_EN || {}));   // the pairs the factories registered at load
      // the fact audit: reading .value or .unit of a fact that is not verified while a lab runs (window.__labOn) is recorded
      window.__viol = new Set(); window.__labOn = false; const F = C7D.facts;
      Object.keys(F).forEach((k) => { const e = F[k]; F[k] = new Proxy(e, { get(t, p) { if ((p === 'value' || p === 'unit') && t.status !== 'verified' && window.__labOn) window.__viol.add(k); return t[p]; } }); });
      const AR = /[ء-ي]/, ISO = /[⁦-⁩‎‏‪-‮]/g, ALLOWED = ['ctl', 'tog', 'pre', 'act', 'onSet', 'init', 'calc', 'step', 'draw', 'ro', 'eq'];
      window.__labAr = new Set();   // every Arabic text the labs showed (canvas, controls, readouts), in the dictionary's key form
      const keep = (s) => { s = String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(ISO, '').replace(/\s+/g, ' ').trim(); if (s && AR.test(s)) window.__labAr.add(ilC(s)); };
      const sample = (g, W, H, bg) => { const d = g.getImageData(0, 0, W, H).data; let n = 0, t = 0; for (let i = 0; i < d.length; i += 64) { t++; if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 36) n++; } return n / t; };
      const rgb = (c) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return Array.from(x.getImageData(0, 0, 1, 1).data.slice(0, 3)); };
      // one lesson: open it as a student would (c7OpenLesson: lrnInit, c7lArt, lrnSync), check its lab, draw frames by hand (timed)
      window.__lab = async (id, en) => {
        const r = { id, e: [] }, m = C7LAB_MAP[id]; window.__cvTx = []; window.__cvSmall.clear(); window.__labOn = true;
        try {
          c7OpenLesson(id); const l = lrnCur(), cv = document.getElementById('lCv');
          r.st = c7State('lesson', id); r.at = l.id; r.lab = m.lab;
          if (!cv) { r.e.push('no canvas'); return r; }
          if (LRN.cv !== cv) r.e.push('LRN.cv is not the canvas');
          if (cv.getAttribute('aria-label') !== (en ? m.alt_en : m.alt_ar)) r.e.push('aria-label is not the ' + (en ? 'English' : 'Arabic') + ' alt');
          const o = C7LAB[m.lab](JSON.parse(JSON.stringify(m.params || {}))), extra = Object.keys(o).filter((k) => !ALLOWED.includes(k)); if (extra.length) r.e.push('keys outside the contract: ' + extra);
          const ctl = l.ctl || [], tog = l.tog || [], pre = l.pre || [];
          if (ctl.length > 3 || tog.length > 3 || pre.length > 4 || !(ctl.length + tog.length + pre.length + (l.act ? 1 : 0))) r.e.push(`controls outside the contract: ${ctl.length} ctl, ${tog.length} tog, ${pre.length} pre`);
          if (document.querySelectorAll('#lArt .lctl input[type=range]').length !== ctl.length) r.e.push('slider count is not the ctl count');
          if (document.querySelectorAll('#lArt [data-tg]').length !== tog.length || document.querySelectorAll('#lArt [data-pre]').length !== pre.length || document.querySelectorAll('#lArt [data-act]').length !== (l.act ? 1 : 0) || !document.getElementById('lPlay')) r.e.push('buttons are not the lab\'s');
          const labels = ctl.map((c) => c.ar).concat(tog.map((t) => t.ar), pre.map((p) => p.ar), l.act ? [l.act.ar] : [], l.eq || []); if (labels.some((x) => typeof x !== 'string' || /[<>&"]/.test(x))) r.e.push('a label or formula with an HTML character');
          const ro = l.ro(LRN.st), roBad = !Array.isArray(ro) ? ['not a list'] : (ro.length < 2 || ro.length > 7 ? [ro.length + ' rows'] : []).concat(ro.filter((p) => !Array.isArray(p) || p.length !== 2 || p.some((v) => typeof v !== 'string' || /NaN|undefined|Infinity|null|\[object|[<>&]/.test(v.replace(/<\/?bdi>/g, '')))).map((p) => JSON.stringify(p)));
          if (roBad.length) r.e.push('readouts outside the contract (2-7 rows of plain strings): ' + roBad.join(', ').slice(0, 200));
          if (document.querySelectorAll('#lRo > div').length !== (ro || []).length) r.e.push('the readout panel is not the lab\'s readouts');
          if (!en) { labels.forEach(keep); (ro || []).forEach((p) => p.forEach(keep)); ctl.forEach((c) => { if (c.f) keep(c.f(LRN.st[c.k], LRN.st)); });
            // and each text node of the controls and readouts as the English layer sees it ("<bdi>16 nm</bdi> · مثال" is two nodes)
            ['.lctl', '.presets', '#lRo', '.leq'].forEach((q) => { const e = document.querySelector('#lArt ' + q), w = e && document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let x;
              while (w && (x = w.nextNode())) { const t = ilC(x.data); if (t && AR.test(t)) window.__labAr.add(t); } }); }
          // frames by hand: what lrnLoop does per frame (step while playing, clear, draw), at the canvas's size and at a phone's
          const C = lrnColors(), bg = rgb(C.panel), dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight, g = cv.getContext('2d'), st = LRN.st;
          const shown = () => JSON.stringify([l.ro(st), ctl.map((c) => c.f ? c.f(st[c.k], st) : '')]), shown0 = shown();   // what the page shows (refreshed only after an input)
          LRN.cv = null;   // the real loop rests while the frames are drawn by hand
          const ms = []; window.__cvOn = true;
          for (let k = 0; k < 40; k++) { const a = performance.now(); st.t += 1 / 30; if (l.step) l.step(st, 1 / 30, W, H); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = C.panel; g.fillRect(0, 0, W, H); l.draw(g, W, H, st, C); ms.push(performance.now() - a); }
          r.mean = ms.reduce((a, b) => a + b, 0) / ms.length; r.worst = Math.max(...ms);
          if (shown() !== shown0) r.e.push('playing changed a readout or a slider label (the page refreshes them only after an input): ' + shown0.slice(0, 80) + ' -> ' + shown().slice(0, 80));
          if (sample(g, Math.round(W * dpr), Math.round(H * dpr), bg) < 0.02) r.e.push(`blank canvas at ${W}x${H}`);
          const ph = document.createElement('canvas'); ph.width = 360; ph.height = 203; const gp = ph.getContext('2d'); gp.fillStyle = C.panel; gp.fillRect(0, 0, 360, 203); l.draw(gp, 360, 203, st, C);
          if (sample(gp, 360, 203, bg) < 0.02) r.e.push('blank canvas at 360x203');
          window.__cvOn = false;
          const drawn = window.__cvTx.map((s) => s.replace(ISO, ''));
          if (en) { const left = [...new Set(drawn.filter((s) => AR.test(s)))]; if (left.length) r.e.push('Arabic drawn on the English canvas: ' + left.slice(0, 4).join(' | ')); }
          else drawn.forEach(keep);
          r.n = drawn.length; if (!r.n) r.e.push('no text drawn (every lab names what it shows)');
          if (window.__cvSmall.size) r.e.push('text under 8.5 px: ' + [...window.__cvSmall].slice(0, 4).join(' | ')); window.__cvSmall.clear();
          // the real loop: it advances the lesson while it plays
          LRN.cv = cv; const t1 = st.t; await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(ok))));
          if (!(st.t > t1) || !LRN.run) r.e.push(`lrnLoop did not advance it while playing (t ${t1} -> ${st.t}, run ${LRN.run})`);
          // paused: a slider or toggle that changes what the page shows also changes the canvas (the lab settles without play)
          const pic = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = C.panel; x.fillRect(0, 0, W, H); l.draw(x, W, H, st, C); const d = x.getImageData(0, 0, W, H).data; let h = 0; for (let i = 0; i < d.length; i += 8) h = (h * 31 + d[i]) | 0; return h; };
          const still = []; LRN.play = false;
          try { ctl.forEach((c) => { const inp = document.querySelector(`#lArt input[data-k="${c.k}"]`); if (!inp) return; const p0 = pic(), s0 = shown(); inp.value = +inp.value >= c.max ? c.min : c.max; lrnInput({ target: inp }); if (shown() !== s0 && pic() === p0) still.push('slider ' + c.k); });
            tog.forEach((t) => { const btn = document.querySelector(`#lArt [data-tg="${t.k}"]`); if (!btn) return; const p0 = pic(), s0 = shown(); btn.click(); if (shown() !== s0 && pic() === p0) still.push('toggle ' + t.k); btn.click(); });
          } finally { LRN.play = true; }
          // inputs whose picture belongs to another step or moment of the lesson (the readouts name them at once)
          const QUIET = { E094: ['slider rate'],   // the suction rate shows while suction is applied (steps 2 and 4), not at step 1
            P033: ['slider tgt'],   // the Direct-To target counts only with Direct-To on
            P064: ['slider stn', 'toggle err'],   // both restart the call at its first, still empty step
            P066: ['toggle cl'],   // the clearance shows at the crossing step
            P100: ['slider bk'] };   // the turn starts 2 s into the cycle: before it the picture is level at any bank
          const loud = still.filter((x) => !(QUIET[id] || []).includes(x));
          if (loud.length) r.e.push('paused, an input changed the readouts but not the canvas: ' + loud.join(', '));
          if (en) {   // English sweep: each toggle (they add up), the act up to 11 times, every slider end and preset, with 2/3 s of play after each: nothing Arabic on the canvas or in the controls and readouts
            const left = new Set(), look = async () => { for (let k = 0; k < 20; k++) { st.t += 1 / 30; if (l.step) l.step(st, 1 / 30, W, H);
                if (k % 10 === 9) { window.__cvTx = []; window.__cvOn = true; const c = document.createElement('canvas'); c.width = W; c.height = H; l.draw(c.getContext('2d'), W, H, st, C); window.__cvOn = false; window.__cvTx.forEach((x) => { x = x.replace(ISO, ''); if (AR.test(x)) left.add('canvas: ' + x); }); } }
              lrnSync(); await new Promise((ok) => setTimeout(ok, 20)); ['.lctl', '#lRo'].forEach((q) => { const e = document.querySelector('#lArt ' + q); ((e && e.innerText) || '').split('\n').forEach((x) => { if (AR.test(x)) left.add('page: ' + x.trim()); }); }); };
            const tap = (q) => { const e = document.querySelector('#lArt ' + q); if (e) e.click(); return !!e; };
            LRN.cv = null;
            try { for (const t of tog) { if (tap(`[data-tg="${t.k}"]`)) await look(); }
              if (l.act) for (let k = 0; k < 11; k++) { tap('[data-act]'); await look(); }
              for (const c of ctl) { const inp = document.querySelector(`#lArt input[data-k="${c.k}"]`); if (!inp) continue; for (const v of [c.min, c.max]) { inp.value = v; lrnInput({ target: inp }); await look(); } }
              for (let k = 0; k < pre.length; k++) { tap(`[data-pre="${k}"]`); await look(); }
              for (const t of tog) { if (tap(`[data-tg="${t.k}"]`)) await look(); }
            } finally { LRN.cv = cv; window.__cvOn = false; }
            if (left.size) r.e.push('English sweep: Arabic left ' + [...left].slice(0, 4).join(' | ')); }
          if (en) { await new Promise((ok) => setTimeout(ok, 30));   // the English layer translates the page after a mutation
            const t = ['.lctl', '.presets', '#lRo', '.leq'].map((s) => (document.querySelector('#lArt ' + s) || {}).innerText || '').join(' | ');
            const ar = [...new Set((t.replace(/\s+/g, ' ').match(/[^|]{0,24}[ء-ي][^|]{0,24}/g) || []))];
            if (ar.length) r.e.push('Arabic left in the English controls or readouts: ' + ar.slice(0, 4).join(' / ')); }
        } catch (err) { r.e.push('error: ' + String(err && err.stack || err).slice(0, 300)); } finally { window.__labOn = false; window.__cvOn = false; }
        return r;
      };
    });
    const ONLY = (process.env.LABS_IDS || '').split(',').filter(Boolean);   // LABS_IDS=E030,P018: only these lessons (while fixing a lab)
    const ids = (await pg.evaluate('Object.keys(C7LAB_MAP)')).filter((id) => !ONLY.length || ONLY.includes(id)), res = { ar: [], en: [] };
    for (const id of ids) res.ar.push(await pg.evaluate((id) => window.__lab(id, false), id));
    await pg.evaluate('ilSetLang("en",{save:false}); ilMissStart()'); await pg.waitForTimeout(600);
    for (const id of ids) res.en.push(await pg.evaluate((id) => window.__lab(id, true), id));
    const late = await pg.evaluate('Object.keys(window.C7LAB_EN||{}).filter((k)=>!window.__en0.has(k))');
    ok(!late.length, `every English pair of the labs is registered when the factories run (the books merge them once, at load), none from a frame or a readout later ${late.slice(0, 8).join(' | ')}`);
    // C7_ALW (186j) gives a Cessna text its English on every aircraft, which is safe only while no airliner text is that same text: no
    // key of it is a whole string literal, or a piece between « · » separators, in the sources outside the Cessna files (every file
    // with c172 in its name: 161b, 186g-186p, 191; the flight's 186m holds Cessna-only texts such as its setup help lines)
    { const alw = await pg.evaluate('[...C7_ALW.keys()]'), D = ROOT + '/src/js', rx = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const AIR = fs.readdirSync(D).filter((f) => /\.js$/.test(f) && !/c172/.test(f)).map((f) => fs.readFileSync(D + '/' + f, 'utf8')).join('\n');
      const hit = alw.filter((k) => new RegExp('(?:["\'`>]| · )' + rx(k) + '(?:["\'`<]| · )').test(AIR));
      ok(alw.length > 100 && !hit.length, `no text that takes the Cessna's English on every aircraft (C7_ALW, ${alw.length}) is an airliner text in src/js ${hit.slice(0, 6).join(' | ')}`); }
    const miss = await pg.evaluate('ilMissGet().filter((k)=>window.__labAr.has(k))'), viol = await pg.evaluate('[...window.__viol]'), labAr = await pg.evaluate('window.__labAr.size');
    await pg.evaluate('ilSetLang("ar",{save:false})');
    // a phone: every formula line wraps inside its box (no sideways scroll in the box or the page), Arabic and English
    await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(300); const wide = [];
    for (const L of ['ar', 'en']) { if (L === 'en') { await pg.evaluate('ilSetLang("en",{save:false})'); await pg.waitForTimeout(400); }
      wide.push(...await pg.evaluate(async ([ids, L]) => { const out = []; for (const id of ids) { c7OpenLesson(id); await new Promise((ok) => setTimeout(ok, L === 'en' ? 40 : 0));
        document.querySelectorAll('#lArt .leq .eq').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) out.push(`${id} ${L}: ${e.textContent.slice(0, 40)}`); });
        if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push(`${id} ${L}: the page scrolls sideways`); } return out; }, [ids, L])); }
    await pg.evaluate('ilSetLang("ar",{save:false})'); await pg.setViewportSize({ width: 1000, height: 800 });
    ok(!wide.length, `at 390 px every lab formula line fits its box, Arabic and English (${wide.length}) ${wide.slice(0, 6).join(' | ')}`);
    for (const L of ['ar', 'en']) {
      const bad = res[L].filter((r) => r.e.length || r.st !== 'inline' || r.at !== r.id);
      ok(res[L].length === (ONLY.length ? ids.length : 200) && !bad.length, `${L === 'ar' ? 'Arabic' : 'English'}: the 200 lessons open with their labs in the review copy (inline), canvas drawn at their size and at 360x203, controls and readouts as the lab gives them, lrnLoop advancing them${L === 'en' ? ', nothing Arabic on the canvas or in the controls' : ''} (${res[L].length - bad.length} of ${res[L].length})` + bad.slice(0, 12).map((r) => `\n   ${r.id} (${r.lab}, ${r.st}): ${r.e.join('; ')}`).join('') + (bad.length > 12 ? `\n   and ${bad.slice(12).map((r) => r.id).join(' ')}` : ''));
    }
    ok(!viol.length, `no lab reads the value or unit of a fact that is not verified ${viol.join(' ')}`);
    ok((ONLY.length || labAr > 500) && !miss.length, `English: none of the ${labAr} Arabic texts the labs show is missing from the dictionary (IL.miss) ${miss.slice(0, 8).join(' | ')}`);
    const all = res.ar.concat(res.en).filter((r) => r.mean != null), worst = all.reduce((a, r) => (r.worst > a.worst ? r : a), { worst: 0 }), mean = all.reduce((a, r) => (r.mean > a.mean ? r : a), { mean: 0 });
    const slow = all.filter((r) => r.mean > MAX_MEAN_MS || r.worst > MAX_FRAME_MS);
    console.log(`frame cost (step + draw at about ${await pg.evaluate('(document.getElementById("lCv")||{}).clientWidth||0')} px wide): worst lesson mean ${mean.mean.toFixed(2)} ms (${mean.id}), worst single frame ${worst.worst.toFixed(2)} ms (${worst.id}); text drawn per frame up to ${Math.max(...all.map((r) => r.n / 40)).toFixed(0)} strings`);
    ok(!slow.length, `every lab's mean frame is under ${MAX_MEAN_MS} ms and no frame over ${MAX_FRAME_MS} ms ${slow.slice(0, 5).map((r) => `${r.id} ${r.mean.toFixed(1)}/${r.worst.toFixed(1)} ms`).join(' ')}`);
  } catch (e) { ok(false, 'review copy: ' + String(e.stack || e).slice(0, 400)); }
  errs.forEach((e) => ok(false, 'review copy: ' + e)); await b.close(); finish();
})().catch((e) => { console.error(e); process.exit(1); });
function finish() { console.log(fails.length ? `C172 LABS FAILED: ${fails.length} of ${n}` : `C172 LABS OK: ${n} checks (${Math.round((Date.now() - t0) / 1000)} s)`); process.exit(fails.length ? 1 : 0); }
