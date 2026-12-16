// The owner's review copy (tools/pages/review_book.mjs → dist/review/), opened from disk (file://) as a Claude artifact would show it, with
// no server: c172.html is the new Cessna 172 viewer (100 named parts) as one page that makes no request to any host and logs no error;
// its links go to this copy's views (index.html#part-…, index.html#E…/P…), not to the site; the lessons' «show on the plane» links in
// index.html open c172.html#parts=… with those parts selected; index.html's start view has the button to it; atlas.html's «Cessna 172»
// button and its section-1 Home card open c172.html (and the card links the lessons), not the old 3D-only dialog.
// atlas.html is also the app with the Cessna's text inside it (BIRJIS_C172.full and the {n,z} review payload: 200 lessons, 100 detailed
// part cards, the cockpit mode texts): a Cessna lesson opens with its lab, text, draft badge and a working quiz, a part card shows its
// description, the cockpit's checklist shows its steps. dist/app gets none of it, and no page is over 12 MB.
// Also dist/app, the PUBLIC copy (the app, the viewer, the titles): nothing paid in it, and its buttons and links work.
// Not in check.sh: dist/review is built separately.   usage: node tests/review_book_test.js [--shots DIR]   (after npm run build && node tools/pages/review_book.mjs)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { LOD_PROBE } = require('./lib/lod_probe.cjs');   // lesson of the day, the plan and the journey vs the Cessna lessons this copy shows
const LEAK = require('./lib/leak.cjs');   // the leak tripwires (PLAN 0.1), shared with security_test and c172_gen_test
const ROOT = path.dirname(__dirname), DIR = ROOT + '/dist/review', THREE = fs.readFileSync(ROOT + '/node_modules/three/build/three.min.js');
const si = process.argv.indexOf('--shots'), SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : '';
const F = (f, hash = '') => pathToFileURL(path.join(DIR, f)).href + hash;
const PCAT = JSON.parse(fs.readFileSync(ROOT + '/content/catalog/parts.json', 'utf8')).parts, NAME = Object.fromEntries(PCAT.map((p) => [p.id, p.name_ar]));
const fails = [], oks = []; const ok = (c, m) => (c ? oks : fails).push(m);
(async () => {
  for (const f of ['index.html', 'c172.html', 'atlas.html']) if (!fs.existsSync(path.join(DIR, f))) { console.log(`FAIL dist/review/${f} missing: run node tools/pages/review_book.mjs`); process.exit(1); }
  // ---- the file itself: a page of its own (a second page of an artifact gets no wrapper), small enough
  const src = fs.readFileSync(DIR + '/c172.html', 'utf8'), size = fs.statSync(DIR + '/c172.html').size;
  ok(/^<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width[^"]*">/.test(src), 'c172.html starts with <!doctype html>, <html lang="ar" dir="rtl">, charset and viewport');
  ok(size < 4e6, `c172.html is ${(size / 1e6).toFixed(2)} MB (artifact limit 16 MB)`);
  const css = src.slice(src.indexOf('<style>'), src.indexOf('</style>')), markup = src.replace(/<script>[\s\S]*?<\/script>/g, '').replace(/<style>[\s\S]*?<\/style>/, '');
  ok(!/@import|url\((?!data:)/i.test(css) && !/<(script|img|iframe)[^>]+src=|<link[^>]+href=/i.test(markup), 'c172.html loads no script, stylesheet, font or image by URL (all inline)');
  ok((src.match(/<\/script>/g) || []).length === 2, 'c172.html has exactly its two inline scripts (data + viewer)');
  // ---- atlas.html: the app with the Cessna's own text, for this private copy only (tools/pages/review_book.mjs). BIRJIS_C172.full, then
  // after the app's script the review payload: {n,z} raw-deflate payloads that tests/lib/leak.cjs opens (so the tripwires would catch
  // it in a public copy): the 200 lessons (with facts, glossary terms and sources), the 100 detailed part cards and the cockpit modes
  const AT = fs.readFileSync(DIR + '/atlas.html', 'utf8'), RVP = {};
  ok(AT.startsWith('<!doctype html>\n<meta charset="utf-8">\n<script>window.BIRJIS_C172={hub:"c172.html",lessons:"index.html",full:true};</script>\n'), 'atlas.html: BIRJIS_C172 names c172.html and index.html and says this copy carries the Cessna text (full:true)');
  for (const p of LEAK.payloads(AT)) { let j = null; try { j = JSON.parse(p.text); } catch (e) {} if (!j) continue; if (j.lessons && !RVP.lessons) RVP.lessons = j; else if (j.parts && !RVP.parts) RVP.parts = j; else if (Array.isArray(j.checklist) && !RVP.ck) RVP.ck = j; }
  const CKSRC = JSON.parse(fs.readFileSync(ROOT + '/content/c172/cockpit-modes.json', 'utf8'));
  const nL = RVP.lessons ? Object.keys(RVP.lessons.lessons).length : 0, nC = RVP.parts ? Object.keys(RVP.parts.parts).length : 0;
  ok(nL === 200 && Object.values(RVP.lessons.lessons).every((L) => Array.isArray(L.body) && L.quiz.length >= 3 && L.objectives_ar.length) && Object.keys(RVP.lessons.glossary).length > 100 && Object.keys(RVP.lessons.sources).length > 10 && Object.keys(RVP.lessons.facts).length > 100,
    `atlas.html: the review payload holds the 200 lessons with their facts, glossary terms and sources (${nL} lessons, ${RVP.lessons ? Object.keys(RVP.lessons.glossary).length : 0} terms)`);
  ok(nC === 100 && Object.values(RVP.parts.parts).every((P) => typeof P.description_ar === 'string' && P.description_ar.length > 80), `atlas.html: the review payload holds the 100 detailed part cards (${nC})`);
  ok(!!RVP.ck && RVP.ck.checklist.length === CKSRC.checklist.length && RVP.ck.checklist[0].step_ar === CKSRC.checklist[0].step_ar && typeof RVP.ck.fail_intro_ar === 'string', `atlas.html: the review payload holds the cockpit mode texts (${RVP.ck ? RVP.ck.checklist.length : 0} checklist steps)`);
  // the English of the paid texts (*_en, CLAUDE.md) travels with its Arabic into this private copy, every one as the content file has it
  { const ens = (o, p = '$', out = []) => { if (Array.isArray(o)) o.forEach((x, i) => ens(x, p + '[' + i + ']', out)); else if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (/_en$/.test(k) && k !== 'title_en' && k !== 'name_en') out.push(p + '.' + k + '=' + JSON.stringify(o[k])); else ens(o[k], p + '.' + k, out); } return out; };
    const rdc = (f) => JSON.parse(fs.readFileSync(ROOT + '/' + f, 'utf8')), bad = []; let n = 0;
    for (const t of ['engineer', 'pilot']) for (const f of fs.readdirSync(ROOT + '/content/c172/lessons/' + t).filter((x) => x.endsWith('.json'))) { const L = rdc(`content/c172/lessons/${t}/${f}`), a = ens(L), b = RVP.lessons ? ens(RVP.lessons.lessons[L.id] || {}) : []; n += a.length; if (a.join() !== b.join()) bad.push(L.id); }
    for (const f of fs.readdirSync(ROOT + '/content/c172/parts').filter((x) => x.endsWith('.json'))) { const P = rdc('content/c172/parts/' + f), a = ens(P), b = RVP.parts ? ens(RVP.parts.parts[P.id] || {}) : []; n += a.length; if (a.join() !== b.join()) bad.push(P.id); }
    { const a = ens({ checklist: CKSRC.checklist, failures: CKSRC.failures, sim_intro_en: CKSRC.sim_intro_en, sim_realign_en: CKSRC.sim_realign_en, fail_intro_en: CKSRC.fail_intro_en }).filter((x) => !/=undefined$/.test(x));
      const b = RVP.ck ? ens({ checklist: RVP.ck.checklist, failures: RVP.ck.failures, sim_intro_en: RVP.ck.sim_intro_en, sim_realign_en: RVP.ck.sim_realign_en, fail_intro_en: RVP.ck.fail_intro_en }).filter((x) => !/=undefined$/.test(x)) : []; n += a.length; if (a.join() !== b.join()) bad.push('cockpit modes'); }
    ok(!bad.length, `atlas.html: the review payload carries every English text of the lessons, part cards and cockpit modes as the content files have it (${n} today) ${bad.slice(0, 6).join(' ')}`); }
  ok(/<\/script>\n<script>\/\* the owner's private review copy only[^\n]*\nwindow\.BIRJIS_C172_REVIEW=\{lessons:\{n:\d+,z:"/.test(AT) && (AT.match(/<\/script>/g) || []).length === (fs.readFileSync(ROOT + '/dist/aircraft-atlas.html', 'utf8').match(/<\/script>/g) || []).length + 2 && LEAK.tripHits(AT).length > 0,
    'atlas.html: the payload is its own script right after the app\'s, and the leak tripwire sees inside it');
  // every page of both copies stays far below the artifact limit (16 MB)
  for (const d of ['review', 'app']) for (const f of fs.existsSync(ROOT + '/dist/' + d) ? fs.readdirSync(ROOT + '/dist/' + d).filter((x) => x.endsWith('.html')) : []) {
    const sz = fs.statSync(path.join(ROOT, 'dist', d, f)).size; ok(sz < 12e6, `dist/${d}/${f} is ${(sz / 1e6).toFixed(2)} MB (< 12 MB)`); }
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(w, h, url, o = {}) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }), pg = await ctx.newPage(), errs = [], net = [];
    pg.on('pageerror', (e) => errs.push('page error: ' + String(e).slice(0, 200)));
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    pg.on('request', (q) => { if (/^https?:/i.test(q.url())) net.push(q.url()); });
    if (o.app) { // atlas.html is the app: three.js r128 from cdnjs and the fonts from Google, answered here (no network); its preview sign-in done once
      await pg.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: THREE }));
      await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
      await pg.addInitScript(() => { try { localStorage.setItem('birjis-preview-user', JSON.stringify({ email: 't@example.com', name: '', paidUntil: 0, active: false, admin: false, google: false, password: false, preview: true })); } catch (e) {} }); }
    await pg.goto(url, { waitUntil: 'load' }); return { ctx, pg, errs, net };
  }
  const ready = (pg) => pg.waitForFunction('window.__v3d&&__v3d.nodes().length', null, { timeout: 90000 });
  const cardTitle = (pg) => pg.evaluate('document.querySelector(".vcard")&&!document.querySelector(".vcard").hidden?document.querySelector(".vcard h3").textContent:""');
  const clean = (S, tag, net = true) => { S.errs.forEach((e) => fails.push(`${tag}: ${e}`)); if (net) ok(!S.net.length, `${tag}: no request to any http(s) host ${[...new Set(S.net)].slice(0, 5).join(' ')}`); };

  // ---- c172.html at a phone and a desktop size: the viewer starts by itself, 100 named parts, right to left, no sideways scroll
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const S = await open(w, h, F('c172.html')), pg = S.pg, T = `c172.html ${w}px`;
    try {
      await ready(pg); await pg.waitForTimeout(2500);
      ok((await pg.evaluate('__v3d.nodes().length')) === 100, `${T}: the viewer reports 100 named part nodes`);
      ok((await pg.evaluate('__v3d.trial')) === true, `${T}: the viewer wears the trial model's outside, from the page's own script`);
      ok(await pg.evaluate('document.documentElement.dir==="rtl"&&document.documentElement.lang==="ar"&&!!document.querySelector(".vstage canvas")'), `${T}: rtl, Arabic, a canvas`);
      ok(await pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), `${T}: no sideways scroll`);
      ok(await pg.evaluate('document.fonts.ready.then(()=>[...document.fonts].some((f)=>f.family.includes("IBM Plex Sans Arabic")&&f.status==="loaded"))'), `${T}: the inline Arabic font loaded`);
      const drawn = await pg.evaluate(() => { window.__v3d.stats(); /* renders now: the WebGL drawing buffer is read in the same task */ const c = document.querySelector('.vstage canvas'), t = document.createElement('canvas'); t.width = 120; t.height = 90; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 120, 90);
        const d = g.getImageData(0, 0, 120, 90).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 300) k++; return k / (d.length / 4); });   // the white plane on the dark studio
      ok(drawn > 0.03, `${T}: the plane is drawn (${(drawn * 100).toFixed(1)}% light pixels)`);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: `${SHOTS}/review-c172-${w}x${h}.png` }); }
      const bar = await pg.evaluate(() => { const b = document.querySelector('.vbar').getBoundingClientRect(); return [...document.querySelectorAll('.vbar > *')].filter((k) => { const r = k.getBoundingClientRect(); return !(r.left >= b.left - 0.5 && r.right <= b.right + 0.5 && r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5 && r.left >= 0 && r.right <= innerWidth && r.width >= 44 && r.height >= 44); }).map((k) => k.title || k.dataset.a); });
      ok(!bar.length, `${T}: every toolbar button (⋯ and fullscreen too) inside the bar and the screen, 44 px or more ${bar.join(', ')}`);
      if (w === 1280) {
        await pg.evaluate('__v3d.select("propeller")'); await pg.waitForTimeout(600);
        const L = await pg.evaluate('({card:[...document.querySelectorAll(".vcard a")].map((a)=>a.getAttribute("href")), cockpit:!!document.querySelector(".vbar .vlink")})');
        ok(L.card.length === 1 && L.card[0] === 'index.html#part-propeller' && !L.cockpit, `${T}: the card links this copy's part view, no Meyslon or cockpit link (they need the site) ${JSON.stringify(L)}`);
        await pg.evaluate('__v3d.select(null); __v3d.tour("fuel")'); await pg.waitForTimeout(800);
        ok(/^index\.html#[EP]\d{3}$/.test(await pg.evaluate('(document.querySelector(".vtour a.btn")||{}).getAttribute?.("href")||""')), `${T}: a guided tour links its lesson in index.html`); await pg.evaluate('__v3d.tour("")');
        await pg.evaluate('location.hash="parts=spinner"'); await pg.waitForTimeout(900); ok((await cardTitle(pg)) === NAME.spinner, `${T}: a new #parts=spinner selects the spinner`);
        await Promise.all([pg.waitForURL((u) => /index\.html#part-spinner$/.test(u.href), { timeout: 15000 }), pg.click('.vcard a.btn')]); await pg.waitForTimeout(600);
        ok(await pg.evaluate('!document.querySelector("main [data-v=\\"part-spinner\\"]").hidden'), `${T}: «البطاقة الكاملة» opens the spinner card in index.html`);
      }
    } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
    clean(S, T); await S.ctx.close();
  }

  // ---- c172.html#parts=… on phones and a desktop: the stage lands 8 px below the sticky header (one or two lines here, and shorter once the
  // inline Arabic font has swapped in), not under it; no part label shows through the card
  for (const [w, h] of [[360, 844], [390, 844], [412, 844], [480, 844], [1280, 800]]) {
    const S = await open(w, h, F('c172.html', '#parts=nose_gear_strut')), pg = S.pg, T = `c172.html#parts=nose_gear_strut ${w}px`;
    try {
      await ready(pg); await pg.evaluate('document.fonts.ready'); await pg.waitForTimeout(1500);
      const d = await pg.evaluate(() => { const h = document.querySelector('.rv-top').getBoundingClientRect().bottom, s = document.querySelector('.v3d').getBoundingClientRect().top, c = document.querySelector('.vcard').getBoundingClientRect();
        const over = [...document.querySelectorAll('.vlabel')].filter((l) => { const r = l.getBoundingClientRect(); return getComputedStyle(l).display !== 'none' && r.width > 0 && r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; }).length;
        return { header: Math.round(h), stage: Math.round(s), y: Math.round(scrollY), end: scrollY >= document.documentElement.scrollHeight - innerHeight - 1, card: !document.querySelector('.vcard').hidden, over }; });
      ok((await cardTitle(pg)) === NAME.nose_gear_strut && d.y > 0 && d.stage >= d.header && (Math.abs(d.stage - d.header - 8) <= 2 || d.end), `${T}: the part is selected and the stage lands 8 px below the header ${JSON.stringify(d)}`);
      ok(d.card && !d.over, `${T}: no part label overlaps the open card ${JSON.stringify(d)}`);
    } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
    clean(S, T); await S.ctx.close(); }

  // ---- index.html: the button on the start view; a lesson's «show on the plane» link opens c172.html with its parts selected
  { const S = await open(1280, 800, F('index.html')), pg = S.pg, T = 'index.html';
    try {
      const btn = await pg.evaluate('[...document.querySelectorAll("[data-v=index] a.btn")].find((a)=>a.getAttribute("href")==="c172.html")?.textContent||""');
      ok(btn === 'افتح المجسّم ثلاثي الأبعاد (100 قطعة)', `${T}: the start view has «${btn}» → c172.html`);
      const L = await pg.evaluate('({site:document.querySelectorAll("a[href^=\\"/c172/?parts\\"]").length, lessons:[...document.querySelectorAll("article[data-v^=E] a.show3d, article[data-v^=P] a.show3d")].map((a)=>a.getAttribute("href")), parts:document.querySelectorAll("article[data-v^=part-] a.show3d[href^=\\"c172.html#parts=\\"]").length})');
      ok(!L.site && L.lessons.length > 50 && L.lessons.every((h) => /^c172\.html#parts=[a-z0-9_,]+(&mode=[a-z]+)?$/.test(h)), `${T}: ${L.lessons.length} lesson links «اعرض على الطائرة» go to c172.html#parts=… (none to the site)`);
      ok(L.parts === 100, `${T}: every part card has «اعرضها على الطائرة» → c172.html#parts=<id> (${L.parts})`);
      const pick = L.lessons.find((h) => h.includes(',')) || L.lessons[0], first = decodeURIComponent(pick.split('#parts=')[1]).split(/[,&]/)[0];
      await Promise.all([pg.waitForURL((u) => u.pathname.endsWith('/c172.html'), { timeout: 15000 }), pg.goto(new URL(pick, pg.url()).href)]); await ready(pg); await pg.waitForTimeout(1200);
      ok((await cardTitle(pg)) === NAME[first], `${T}: ${pick} opens c172.html with «${NAME[first]}» selected`);
    } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
    clean(S, T); await S.ctx.close(); }

  // ---- atlas.html (the app): the Cessna 172 is the fourth aircraft of the selector (no separate button); the section-1 Home card links
  // c172.html and the lessons
  { const S = await open(1280, 800, F('atlas.html'), { app: true }), pg = S.pg, T = 'atlas.html';
    try {
      await pg.waitForFunction('typeof setTab==="function"&&typeof c7Where==="function"&&!!document.querySelector(\'.top .seg [data-ac="c172"]\')', null, { timeout: 30000 }); await pg.waitForTimeout(1200);
      ok(await pg.evaluate('!document.querySelector(\'meta[name="birjis-acct"]\')&&c7Where().hub==="c172.html"&&!document.getElementById("c7Btn")'), `${T}: the review copy names c172.html as the Cessna section, and has no separate Cessna button`);
      await pg.evaluate('setTab("home")'); await pg.waitForTimeout(800);
      const card = await pg.evaluate('[...document.querySelectorAll(".secv2c")][0]?.querySelectorAll("a.btn")?[...document.querySelectorAll(".secv2c")][0].querySelectorAll("a.btn").length&&[...[...document.querySelectorAll(".secv2c")][0].querySelectorAll("a.btn")].map((a)=>a.getAttribute("href")):[]');
      ok(JSON.stringify(card) === '["c172.html","index.html"]', `${T}: section-1 Home card links the full model and the lessons ${JSON.stringify(card)}`);
      // its first button «افتح في التطبيق» picks the Cessna in the app itself (AMENDMENTS 14: this line used to say there is none)
      ok(await pg.evaluate('(b=>!!b&&b.dataset.secac==="c172"&&b.textContent.trim()==="افتح في التطبيق")(document.querySelector(".secv2c .secv2b>*"))'), `${T}: section-1 Home card opens the Cessna in the app first`);
      await pg.click('.secv2c [data-secac="c172"]'); await pg.waitForFunction('S.ac==="c172"&&S.tab==="parts"', null, { timeout: 30000 }).catch(() => {});
      ok(await pg.evaluate('S.ac==="c172"&&S.tab==="parts"&&location.pathname.endsWith("/atlas.html")'), `${T}: «افتح في التطبيق» on the section-1 card picks the Cessna and opens Parts`);
      // the strip is redrawn on every account change ("acct": the preview sign-in, the owner check); its airliner buttons must still work after that
      await pg.evaluate('setTab("home")'); await pg.waitForTimeout(600); await pg.evaluate('acRefresh()'); await pg.evaluate('document.querySelector("[data-secac=b737]").click()'); await pg.waitForTimeout(900);
      ok(await pg.evaluate('document.querySelectorAll(".secv2").length<=1&&S.ac==="b737"&&S.tab==="parts"'), `${T}: after an account change the redrawn section-2 card button still opens the 737 in the viewer`);
      // the 172 button of the selector picks the Cessna inside the app (no other page)
      await pg.click('.top .seg [data-ac="c172"]'); await pg.waitForFunction('S.ac==="c172"&&(!GLOK||(GL.dbg()&&GL.dbg().key==="c172"))', null, { timeout: 30000 }); await pg.waitForTimeout(600);
      ok(await pg.evaluate('location.pathname.endsWith("/atlas.html")&&Object.keys(PARTS).filter(partVisible).length===100&&!document.querySelector(".c7")'), `${T}: the 172 button picks the Cessna inside the app, with its 100 parts`);
      // the Cessna's text is in this copy: every Cessna item reads "inline", nothing is locked, nothing is asked of a server
      ok(await pg.evaluate('acC7Full()&&!!C7_INLINE.lessons&&!!C7_INLINE.parts&&!!C7_INLINE.ckmodes&&["E001","E002","P100"].every((x)=>c7State("lesson",x)==="inline")&&c7State("part","propeller")==="inline"&&!acLocked("lesson","c7e",1)&&!acLocked("part","c7_propeller")&&!acLocked("cockpit","check")'), `${T}: the review payload fills C7_INLINE; every Cessna lesson, card and cockpit mode is "inline" and open`);
      // every Cessna lesson is readable here: the lesson of the day and the daily plan may offer them, the journey lists both books
      const lod = await pg.evaluate(LOD_PROBE);
      ok(!lod.bad.length && lod.c7.length > 50 && lod.planC7.length > 100 && lod.dash === 2, `${T}: lesson of the day (730 days: ${lod.c7.length} Cessna lessons) and the daily plan offer the Cessna lessons too, the journey lists both books ${JSON.stringify({ ...lod, c7: lod.c7.length, planC7: lod.planC7.length })}`);
      // the first Cessna lesson (E001) with its lab (186k1-186k5): the canvas drawn above the text, one slider per ctl
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(800); await pg.evaluate('lrnOpen("c7e",0,false)'); await pg.waitForTimeout(800);
      const lab = await pg.evaluate(() => { const cv = document.getElementById('lCv'), l = LESSONS.c7e[0]; if (!cv) return { canvas: false };
        const x = document.createElement('canvas').getContext('2d'); x.fillStyle = lrnColors().panel; x.fillRect(0, 0, 1, 1); const bg = x.getImageData(0, 0, 1, 1).data, d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
        let n = 0, t = 0; for (let i = 0; i < d.length; i += 64) { t++; if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 36) n++; }
        return { canvas: true, id: l.id, lab: (l._lab || {}).lab, cv: LRN.cv === cv, inked: +(n / t).toFixed(3), sliders: document.querySelectorAll('#lArt .lctl input[type=range]').length, ctl: (l.ctl || []).length,
          above: !!document.querySelector('#lArt .c7l') && !!(cv.compareDocumentPosition(document.querySelector('#lArt .c7l')) & 4) }; });
      ok(lab.canvas && lab.id === 'E001' && !!lab.lab && lab.cv && lab.inked > 0.02 && lab.sliders === lab.ctl && lab.above, `${T}: the Cessna lesson c7e:0 (E001) shows its lab above its text, drawn, one slider per control ${JSON.stringify(lab)}`);
      // a Cessna lesson (E002, not a free one): its text, the draft badge, the library quiz; all right marks it done
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(800); await pg.evaluate('lrnOpen("c7e",1,false)'); await pg.waitForTimeout(800);
      const RL = RVP.lessons ? RVP.lessons.lessons.E002 : null;
      const ls = await pg.evaluate(() => { const a = document.getElementById('lArt'); return { at: LRN.book + ':' + LRN.i, body: ((a.querySelector('.c7l .lbody') || {}).innerText || '').replace(/\s+/g, ' '), obj: a.querySelectorAll('.c7l .objectives li').length, badge: (a.querySelector('.uiBadge.c7draft') || {}).textContent || '',
        lq: a.querySelectorAll('.lquiz .lq').length, lock: !!a.querySelector('.acLock'), src: a.querySelectorAll('.c7lsrc .sources li').length, terms: a.querySelectorAll('.c7l .terms dt').length, ans: LESSONS.c7e[1].quiz.map((q) => q.a) }; });
      const first = RL ? String(RL.body.find((x) => x.type === 'text').text).split(/\n\s*\n/)[0].replace(/\{\{fact:[^}]+\}\}/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 3).join(' ') : '?';
      ok(ls.at === 'c7e:1' && ls.body.length > 500 && ls.body.includes(first) && ls.obj === RL.objectives_ar.length && ls.badge === 'مسودة قيد المراجعة' && ls.lq === RL.quiz.length && !ls.lock && ls.src === RL.sources.length && ls.terms > 0,
        `${T}: the Cessna lesson c7e:1 (E002) opens with its text («${first}…», ${ls.body.length} chars), its ${ls.obj} objectives, the draft badge, ${ls.lq} quiz questions, ${ls.terms} terms and ${ls.src} sources`);
      for (let qi = 0; qi < ls.ans.length; qi++) { await pg.click(`#lArt .lquiz [data-q="${qi}"][data-o="${ls.ans[qi]}"]`); await pg.waitForTimeout(80); }
      ok(await pg.evaluate('LDONE.has("c7e:1")&&/dn/.test((document.querySelector(\'#lIdx [data-li="1"]\')||{}).className||"")'), `${T}: answering the ${ls.ans.length} questions right marks c7e:1 done (✓ in the index)`);
      // its «اعرض على الطائرة» keeps this copy's own viewer as its address (c172.html#parts=…, for a new tab) and acts inside the app (186l c7lLinks)
      const s3 = await pg.evaluate(() => { const a = document.querySelector('#lArt .c7l a.show3d'); return a ? { href: a.getAttribute('href'), p: a.dataset.c7parts, m: a.dataset.c7mode || '' } : null; });
      ok(!!s3 && s3.p && s3.href === `c172.html#parts=${s3.p}${s3.m ? '&mode=' + s3.m : ''}`, `${T}: c7e:1's «اعرض على الطائرة» names its parts for the app, its address this copy's viewer ${JSON.stringify(s3)}`);
      await pg.click('#lArt .c7l a.show3d'); await pg.waitForFunction((p) => S.tab === 'parts' && S.sel === 'c7_' + p.split(',')[0], s3 ? s3.p : 'x', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(300);
      ok(await pg.evaluate((p) => S.ac === 'c172' && S.tab === 'parts' && S.sel === 'c7_' + p.split(',')[0] && location.pathname.endsWith('/atlas.html') && !location.hash, s3 ? s3.p : 'x'), `${T}: a click shows the parts on the Cessna in the app (Parts tab, the first part selected), no other page`);
      // a detailed part card: its description and inspection points
      const PC = RVP.parts ? RVP.parts.parts.propeller : null;
      await pg.evaluate('setTab("parts"); select("c7_propeller")'); await pg.waitForTimeout(900);
      const pc = await pg.evaluate('(()=>{const d=document.getElementById("c7Det"); return {shown:!!d&&!d.hidden, t:d?d.innerText.replace(/\\s+/g," "):"", li:d?d.querySelectorAll("ul li").length:0, lock:!!document.querySelector("#card .acLock")};})()');
      const desc = PC ? String(PC.description_ar).replace(/\{\{fact:[^}]+\}\}/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 3).join(' ') : '?';
      ok(pc.shown && !pc.lock && pc.t.includes('الوصف') && pc.t.includes(desc) && pc.li >= PC.inspection_ar.length, `${T}: the propeller's detailed card shows its description («${desc}…») and ${pc.li} list items`);
      // the card's lesson link opens that lesson in the Lessons tab, with its text (inline in this copy)
      const pl = PC.lessons[0]; await pg.evaluate('uiCardToggle(true)'); await pg.waitForTimeout(300); await pg.click(`#c7Det button[data-c7lesson="${pl}"]`);
      await pg.waitForFunction('S.tab==="learn"&&!!document.querySelector("#lArt .c7l .lbody")', null, { timeout: 15000 }).catch(() => {});
      const pk = await pg.evaluate((id) => ({ at: LRN.book + ':' + LRN.i, want: (C7L.at[id] || []).join(':'), body: ((document.querySelector('#lArt .c7l .lbody') || {}).innerText || '').length }), pl);
      ok(pk.at === pk.want && pk.body > 300, `${T}: the propeller card's lesson link ${pl} opens that lesson in the Lessons tab with its text ${JSON.stringify(pk)}`);
      // the cockpit's checklist mode: its steps come from the payload
      await pg.evaluate('setTab("ckpt")'); await pg.waitForFunction('typeof CK7!=="undefined"&&!!CK7.m', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(600);
      await pg.evaluate('CK7.m&&CK7.m.setMode("check")'); await pg.waitForTimeout(900);
      const ck = await pg.evaluate('(()=>{const h=document.querySelector("#tp .ck7host"), m=h&&h.shadowRoot&&h.shadowRoot.querySelector("#ckMode"); return {m:m?m.innerText.replace(/\\s+/g," "):"", lock:!!document.querySelector("#ck7Lock .acLock")};})()');
      ok(!ck.lock && ck.m.includes(CKSRC.checklist[0].phase_ar) && /الخطوة 1 من/.test(ck.m) && !/على موقع بيرجس/.test(ck.m), `${T}: the cockpit's checklist mode shows its steps from the payload «${ck.m.slice(0, 60)}»`);
      await pg.evaluate('CK7.m&&CK7.m.setMode("explore"); setTab("home")'); await pg.waitForTimeout(600);
      await Promise.all([pg.waitForURL((u) => u.pathname.endsWith('/c172.html'), { timeout: 15000 }), pg.click('.secv2c a.btn[href="c172.html"]')]);
      ok(pg.url().endsWith('/c172.html'), `${T}: the section-1 card's 3D model link opens c172.html`);
      await ready(pg); ok((await pg.evaluate('__v3d.nodes().length')) === 100, `${T} → c172.html: the new viewer with 100 parts`);
    } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
    S.errs.forEach((e) => fails.push(`${T}: ${e}`)); ok(S.net.every((u) => /cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u)), `${T}: only the hosts an artifact allows (cdnjs, Google Fonts)`); await S.ctx.close(); }

  // ---- each Claude copy is its pages and nothing else (review_book.mjs prints the list): the Cessna's outside (the trial model, site/v2/viewer/
  // c172-shell.bin) rides inside the app page as C7SHELL.b64 and inside c172.html's script, never as a file beside them: the site alone
  // serves it as /vendor/c172-shell-<hash>.bin (tools/mksite.py), so nothing in a copy points at vendor/ or a .bin
  { const want = { review: ['atlas.html', 'c172.html', 'index.html'], app: ['c172.html', 'index.html', 'lessons.html'] }, bad = [];
    for (const d of Object.keys(want)) { const got = fs.existsSync(ROOT + '/dist/' + d) ? fs.readdirSync(ROOT + '/dist/' + d).sort() : [];
      if (JSON.stringify(got) !== JSON.stringify(want[d])) bad.push(`dist/${d} holds ${got.join(', ')}`);
      for (const f of got) { const t = fs.readFileSync(ROOT + '/dist/' + d + '/' + f, 'utf8'); if (/(?:src|href)=["']?\/?vendor\/|url\(["']?\/?vendor\/|url:"[^"]*\.bin"/.test(t)) bad.push(`dist/${d}/${f} points at a vendor/ or shell file`);
        if (/var C7SHELL=/.test(t) && !/var C7SHELL=\{v:1,bytes:\d+,b64:"QjdTS/.test(t)) bad.push(`dist/${d}/${f}: C7SHELL is not inline`); } }
    const inl = ['dist/app/index.html', 'dist/review/atlas.html', 'dist/aircraft-atlas.html'].filter((f) => !/var C7SHELL=\{v:1,bytes:\d+,b64:"QjdTS/.test(fs.readFileSync(ROOT + '/' + f, 'utf8')));
    ok(!bad.length && !inl.length, `the Claude copies are their pages only (dist/review: ${want.review.join(', ')}; dist/app: ${want.app.join(', ')}), the Cessna's outside inline in the app pages ${[...bad, ...inl.map((f) => f + ' has no inline C7SHELL')].join(' | ')}`); }
  // ---- dist/app: the PUBLIC Claude copy (the owner's shared link): the app, the viewer, the titles. Nothing paid in it: no paragraph or list
  // item of any lesson or part card (every one of them in dist/review/index.html, except a part's function, which the site's viewer shows to
  // everyone), no draft status, no review-copy wording. Served here as the artifact serves it: index.html is a fragment the artifact wraps.
  { const APP = ROOT + '/dist/app', files = ['index.html', 'c172.html', 'lessons.html'];
    if (!files.every((f) => fs.existsSync(path.join(APP, f)))) fails.push('dist/app: index.html, c172.html or lessons.html missing (run node tools/pages/review_book.mjs)');
    else {
      const flat = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
      // render.mjs's own fixed wording is no lesson text: the app carries render.mjs (C7R in src/js/186h-x_c172_data.gen.js), so its string
      // literals are in dist/app, and the review copy prints them in every lesson (the «هذه النقاط تنتظر مراجعة…» line of the review
      // section). An EXACT list, read from render.mjs itself: each text between two tags of each of its string literals and template parts.
      // A paragraph is left out only when it IS one of them (no length or pattern filter, so a real lesson text is never hidden).
      const STATIC = new Set(); { const add = (s) => String(s).split(/<[^>]*>/).map(flat).filter(Boolean).forEach((x) => STATIC.add(x));
        const visit = (n) => { if (!n || typeof n.type !== 'string') return; if (n.type === 'Literal' && typeof n.value === 'string') add(n.value); if (n.type === 'TemplateElement') add(n.value.cooked);
          for (const v of Object.values(n)) { if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v.type === 'string') visit(v); } };
        visit(require('acorn').parse(fs.readFileSync(ROOT + '/site/v2/render.mjs', 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' })); }
      const rv = fs.readFileSync(DIR + '/index.html', 'utf8'), paid = new Set(), fixed = new Set();
      for (const m of rv.matchAll(/<article class="lesson" data-v="((?:E|P|part-)[^"]*)"[^>]*>([\s\S]*?)<\/article>/g)) {
        const body = m[2].replace(/<p class="lead">[\s\S]*?<\/p>/g, (x) => (m[1].startsWith('part-') ? '' : x))   // a part's function is public (the viewer's data)
          .replace(/<p class="disclaimer"[^>]*>[\s\S]*?<\/p>/g, '');   // and so is the educational-use notice
        for (const t of body.matchAll(/<(p|li|h3|td)[^>]*>([\s\S]*?)<\/\1>/g)) { const x = flat(t[2]); if (x.length >= 40) (STATIC.has(x) ? fixed : paid).add(x); } }
      ok(STATIC.size > 20 && [...fixed].every((x) => STATIC.has(x)), `render.mjs's fixed wording left out of the paid texts, exactly: ${STATIC.size} strings read from render.mjs, ${fixed.size} of them in the lessons (${[...fixed].map((x) => '«' + x.slice(0, 30) + '…»').join(' ')})`);
      // searched as tests/lib/leak.cjs expands a file: its text, its \u escapes decoded and every {z,n} raw-deflate payload opened
      const st = { opened: 0, failed: 0 }, app = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(APP, f), 'utf8')])), appText = Object.fromEntries(files.map((f) => [f, LEAK.expandParts(app[f], 3, st).map(flat).join(' \n ')]));
      const leaks = [...paid].filter((x) => files.some((f) => appText[f].includes(x)));
      ok(paid.size > 3000 && !leaks.length && st.opened >= 1 && !st.failed, `dist/app holds no paragraph of the ${paid.size} paid lesson and part-card texts (${st.opened} compressed payloads opened) ${leaks.slice(0, 2).map((x) => x.slice(0, 60)).join(' | ')}`);
      // the tripwire: no private review payload (BIRJIS_C172_REVIEW) and no paid field as an object key, in dist/app nor in the plain Claude copy
      const plain = ROOT + '/dist/aircraft-atlas.html', trips = [...files.map((f) => ['dist/app/' + f, app[f]]), ...(fs.existsSync(plain) ? [['dist/aircraft-atlas.html', fs.readFileSync(plain, 'utf8')]] : [])]
        .flatMap(([f, t]) => LEAK.tripHits(t).map((h) => `${f}: ${h}`));
      ok(fs.existsSync(plain) && !trips.length, `leak tripwire: no BIRJIS_C172_REVIEW and no paid field key (${LEAK.PAID_FIELDS.join(', ')}) in dist/app or dist/aircraft-atlas.html ${trips.slice(0, 3).join(' | ')}`);
      // the paragraphs above come from the Arabic review book: the English of every kind is probed too (tests/lib/en_probes.cjs: each *_en
      // sentence of the lessons, the free ones included since this copy carries no lesson text, of the part cards and of the cockpit modes),
      // in each file as it is, its payloads opened, and its text without tags
      { const EP = require('./lib/en_probes.cjs')({ free: true }), ET = EP.probes.map((p) => p[2]), raws = [...files.map((f) => ['dist/app/' + f, app[f]]), ...(fs.existsSync(plain) ? [['dist/aircraft-atlas.html', fs.readFileSync(plain, 'utf8')]] : [])];
        const texts = raws.flatMap(([f, t]) => { const x = LEAK.expand(t); return [[f, x], [f + ' (text)', flat(x)]]; }), hits = LEAK.probeHits(texts.map((x) => x[1]), ET);
        ok(ET.length > 15000 && ['text_en', 'items_en', 'q_en', 'choices_en', 'explain_en', 'objectives_en', 'description_en', 'inspection_en', 'step_en'].every((k) => EP.kinds.includes(k)) && !hits.length,
          `dist/app and dist/aircraft-atlas.html hold no paid Cessna English (${ET.length} sentences of ${EP.kinds.length} *_en kinds) ${hits.slice(0, 3).map(([pi, ti]) => `${EP.probes[pi][0]} ${EP.probes[pi][1]} in ${texts[ti][0]}: «${ET[pi].slice(0, 40)}»`).join(' | ')}`); }
      // the markup of the two new pages (their styles hold the site's .badge-draft class, unused), and the app's links
      const markup = (h) => h.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<script>[\s\S]*?<\/script>/g, '');
      const bad = [...['c172.html', 'lessons.html'].filter((f) => /نسخة المراجعة|مسودة|قيد المراجعة|class="badge-draft"|href="index\.html#|href="atlas\.html"/.test(markup(app[f]))),
        ...(/نسخة المراجعة|href="atlas\.html"|index\.html#(?:[EP]\d|part-)/.test(app['index.html']) ? ['index.html'] : [])];
      ok(!bad.length, 'dist/app: no draft status, no review-copy wording, no link to the review copy ' + bad.join(' '));
      ok(app['index.html'].startsWith('<script>window.BIRJIS_C172={hub:"c172.html",lessons:"lessons.html"};</script>\n') && !/^<!doctype/i.test(app['index.html']), 'dist/app/index.html is the app as a fragment (the artifact wraps it), its Cessna section = c172.html + lessons.html');
      ok(app['index.html'].slice(app['index.html'].indexOf('\n') + 1) === fs.readFileSync(plain, 'utf8') && files.every((f) => !/BIRJIS_C172_REVIEW|full:true|C7_INLINE\.(lessons|parts|ckmodes)=/.test(app[f])), 'dist/app/index.html is that prefix plus dist/aircraft-atlas.html byte for byte: no review payload, no full:true');
      const L = app['lessons.html'], nE = (L.match(/<li data-id="E\d{3}">/g) || []).length, nP = (L.match(/<li data-id="P\d{3}">/g) || []).length, nParts = (L.match(/<li data-id="part-[a-z0-9-]+"><a href="c172\.html#parts=/g) || []).length;
      ok(nE === 100 && nP === 100 && nParts === 100, `lessons.html: 100 + 100 lesson titles and 100 parts, each part linking the model (${nE}, ${nP}, ${nParts})`);
      const http = require('http'), T0 = { '.html': 'text/html; charset=utf-8' };
      const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/^\/+/, '') || 'index.html'; if (!files.includes(f)) { r.writeHead(404); return r.end(); }
        let body = app[f]; if (f === 'index.html') body = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"></head><body>\n' + body + '\n</body></html>';
        r.writeHead(200, { 'content-type': T0['.html'] }); r.end(body); });
      await new Promise((o) => srv.listen(0, '127.0.0.1', o)); const U = `http://127.0.0.1:${srv.address().port}/`, local = (u) => u.startsWith(U);
      const appOk = (S, T) => { S.errs.forEach((e) => fails.push(`${T}: ${e}`)); const ext = S.net.filter((u) => !local(u)); ok(ext.every((u) => /cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u)), `${T}: no host but the artifact's (cdnjs, Google Fonts) ${[...new Set(ext)].slice(0, 3).join(' ')}`); };
      // the app: 737, 747, 172 and A380 open in the viewer; the Cessna card links the model and the titles, and its model link opens c172.html
      { const S = await open(1280, 800, U, { app: true }), pg = S.pg, T = 'public app';
        try {
          await pg.waitForFunction('typeof setTab==="function"&&typeof setAc==="function"&&!!document.querySelector(\'.top .seg [data-ac="c172"]\')', null, { timeout: 30000 }); await pg.waitForTimeout(1200);
          ok(await pg.evaluate('c7Where().hub==="c172.html"&&c7Where().lessons==="lessons.html"'), `${T}: the Cessna section is c172.html and lessons.html`);
          ok(await pg.evaluate('!acC7Full()&&typeof BIRJIS_C172_REVIEW==="undefined"&&!C7_INLINE.lessons&&!C7_INLINE.parts&&!C7_INLINE.ckmodes&&c7State("lesson","E001")==="absent"&&c7State("part","propeller")==="absent"'), `${T}: no review payload: every Cessna lesson and card is "absent" (titles and names only)`);
          const lod = await pg.evaluate(LOD_PROBE);
          ok(!lod.bad.length && lod.same === 730 && !lod.c7.length && !lod.planBad.length && !lod.planC7.length && lod.dash === 0, `${T}: lesson of the day (730 days), the daily plan and the journey offer no Cessna lesson (titles only here) and keep the library's picks ${JSON.stringify(lod).slice(0, 200)}`);
          const acs = []; let trial = null; for (const ac of ['b737', 'b747', 'c172', 'a380']) { await pg.evaluate((a) => { setAc(a); setTab('parts'); }, ac); await pg.waitForTimeout(900); acs.push(await pg.evaluate('S.ac'));
            if (ac === 'c172') trial = await pg.evaluate('({trial:!!(GL.dbg()&&GL.dbg().c7trial), drawn:!!(GL.dbg()&&GL.dbg().c7drawn), pending:c7ShellPending()})'); }
          ok(trial && trial.trial && !trial.drawn && !trial.pending && !S.net.some((u) => /c172-shell|\/vendor\//.test(u)), `${T}: the Cessna wears the trial model's outside from the page itself (no file asked for) ${JSON.stringify(trial)}`);
          ok(JSON.stringify(acs) === '["b737","b747","c172","a380"]' && !(await pg.evaluate('!!document.getElementById("c7Btn")')), `${T}: the 737, the 747, the Cessna 172 and the A380 each open in the viewer, no separate Cessna button ${JSON.stringify(acs)}`);
          await pg.evaluate('setTab("home")'); await pg.waitForTimeout(800);
          const card = await pg.evaluate('[...(document.querySelector(".secv2c")||document.body).querySelectorAll("a.btn")].map((a)=>a.getAttribute("href"))');
          ok(JSON.stringify(card) === '["c172.html","lessons.html"]' && await pg.evaluate('!!document.querySelector(".secv2c .secv2b>[data-secac=c172]:first-child")'), `${T}: section-1 Home card opens the Cessna in the app, and links the model and the titles ${JSON.stringify(card)}`);
          await Promise.all([pg.waitForURL((u) => u.pathname.endsWith('/c172.html'), { timeout: 15000 }), pg.click('.secv2c a.btn[href="c172.html"]')]); await ready(pg); await pg.waitForTimeout(1500);
          ok((await pg.evaluate('__v3d.nodes().length')) === 100, `${T}: the section-1 card's model link opens the new viewer with 100 parts`);
          await pg.evaluate('__v3d.select("propeller")'); await pg.waitForTimeout(600);
          const C = await pg.evaluate('({card:[...document.querySelectorAll(".vcard a")].map((a)=>a.getAttribute("href")), cockpit:!!document.querySelector(".vbar .vlink"), nav:[...document.querySelectorAll("main > .toolbar a")].map((a)=>a.getAttribute("href"))})');
          ok(JSON.stringify(C.card) === '["lessons.html#part-propeller"]' && !C.cockpit && JSON.stringify(C.nav) === '["lessons.html","index.html"]', `${T} → c172.html: the card links the titles page, the bar no cockpit, the page the titles and the app ${JSON.stringify(C)}`);
          await pg.evaluate('__v3d.select(null); __v3d.tour("fuel")'); await pg.waitForTimeout(800);
          ok(/^lessons\.html#[EP]\d{3}$/.test(await pg.evaluate('(document.querySelector(".vtour a.btn")||{}).getAttribute?.("href")||""')), `${T} → c172.html: a guided tour links its lesson title`); await pg.evaluate('__v3d.tour(""); __v3d.select("propeller")'); await pg.waitForTimeout(600);
          await Promise.all([pg.waitForURL((u) => /lessons\.html#part-propeller$/.test(u.href), { timeout: 15000 }), pg.click('.vcard a.btn')]); await pg.waitForTimeout(800);
          const H = await pg.evaluate('({tab:document.querySelector(".rv-tabs [aria-selected=true]").dataset.for, hit:(document.querySelector("li.hit")||{}).dataset?.id, shown:!!document.querySelector("li.hit")&&!document.querySelector("li.hit").closest("ul").hidden})');
          ok(H.tab === 'parts' && H.hit === 'part-propeller' && H.shown, `${T} → lessons.html: «البطاقة الكاملة» opens the parts list on the propeller ${JSON.stringify(H)}`);
          await Promise.all([pg.waitForURL((u) => /c172\.html#parts=propeller$/.test(u.href), { timeout: 15000 }), pg.click('li.hit a')]); await ready(pg); await pg.waitForTimeout(1200);
          ok((await cardTitle(pg)) === NAME.propeller, `${T} → c172.html: the part's row on the titles page shows it on the plane`);
          await Promise.all([pg.waitForURL((u) => u.pathname === '/' || u.pathname.endsWith('/index.html'), { timeout: 15000 }), pg.click('main > .toolbar a[href="index.html"]')]);
          await pg.waitForFunction('!!document.querySelector(\'.top .seg [data-ac="c172"]\')', null, { timeout: 30000 }); ok(true, `${T} → c172.html: «رجوع للتطبيق» opens the app again`);
        } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
        appOk(S, T); await S.ctx.close(); }
      // the titles page on a phone: right to left, no sideways scroll, #P010 opens the pilot list on that lesson, the search finds a part
      { const S = await open(390, 844, U + 'lessons.html#P010'), pg = S.pg, T = 'public lessons.html 390px';
        try {
          await pg.waitForTimeout(800);
          const D = await pg.evaluate('({rtl:document.documentElement.dir==="rtl"&&document.documentElement.lang==="ar", wide:document.documentElement.scrollWidth<=innerWidth+1, tab:document.querySelector(".rv-tabs [aria-selected=true]").dataset.for, hit:(document.querySelector("li.hit")||{}).dataset?.id, inView:(()=>{const r=(document.querySelector("li.hit")||document.body).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()})');
          ok(D.rtl && D.wide && D.tab === 'pilot' && D.hit === 'P010' && D.inView, `${T}: rtl, no sideways scroll, #P010 opens the pilot list on P010 ${JSON.stringify(D)}`);
          await pg.fill('#q', NAME.propeller); await pg.waitForTimeout(300);
          ok(await pg.evaluate((n) => [...document.querySelectorAll('li[data-id]')].filter((li) => !li.hidden && !li.closest('ul').hidden).some((li) => li.textContent.includes(n)), NAME.propeller), `${T}: the search finds «${NAME.propeller}»`);
        } catch (e) { fails.push(`${T}: ${String(e).slice(0, 300)}`); }
        appOk(S, T); await S.ctx.close(); }
      srv.close(); } }

  await b.close();
  oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  console.log(fails.length ? `REVIEW BOOK FAILED: ${fails.length}` : `REVIEW BOOK OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
