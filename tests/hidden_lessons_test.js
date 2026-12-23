// The library lessons whose subject belongs to other aircraft are hidden by a mark, never deleted or moved (the owner, prompt 5, 2026-12-23;
// src/js/000-visible.js lesOn, content/legacy/lesson-class.json). On the site's page and the full Claude copy, in Arabic and in English:
// all 274 stay in LESSONS at their places; a hidden one is in no list, count, search, quiz pool, review, plan, journey or Meyslon answer, and
// an old link or «last lesson» that names it opens the nearest shown lesson of its book; the numbers and the previous / next buttons walk the
// shown ones; the saved progress of a student who did hidden lessons is kept as it is; with the airliners back, everything shows again.
// usage: node tests/hidden_lessons_test.js      (after npm run build && node tools/pages/review_book.mjs)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const LIB = JSON.parse(fs.readFileSync(ROOT + '/content/legacy/lessons.json', 'utf8')).hand, C = JSON.parse(fs.readFileSync(ROOT + '/content/legacy/lesson-class.json', 'utf8')).lessons;
const HID = LIB.filter((h) => C[h.b + ':' + h.i].cls === 'hide').map((h) => h.b + ':' + h.i), SHOW = LIB.length - HID.length, BOOKS = [...new Set(LIB.map((h) => h.b))];
const first = HID[0], other = HID[HID.length - 1], done = HID.slice(0, 3).concat(LIB.map((h) => h.b + ':' + h.i).filter((k) => !HID.includes(k)).slice(0, 2));
const OLD = { 'atlas-lrn-done': JSON.stringify(done), 'atlas-lrn': JSON.stringify({ b: first.split(':')[0], i: +first.split(':')[1] }), 'atlas-fav': JSON.stringify(['l:' + first]), 'atlas-notes': JSON.stringify({ ['l:' + first]: 'ملاحظة قديمة على درس' }),
  'atlas-srs': JSON.stringify({ [first + ':0']: { b: 0, due: 1, w: 1, t: 1 } }) };
(async () => {
  const serve = (dir) => new Promise((ok) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(dir, p);
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => ok(s)); });
  const S1 = await serve(ROOT + '/dist/site'), S2 = await serve(ROOT + '/dist/claude'), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let n = 0; const fails = [], ok = (c, m) => { n++; if (!c) { fails.push(m); console.log('  ✗ ' + m); } return c; };
  const page = async (srv, w, lang, state, vis) => { const c = await b.newContext({ viewport: { width: w, height: w < 900 ? 844 : 800 }, isMobile: w < 900, hasTouch: w < 900, reducedMotion: 'reduce' }), pg = await c.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
    await pg.route('**/api/**', (r) => r.fulfill(r.request().url().includes('/api/auth/me') ? { status: 200, contentType: 'application/json', body: '{"user":null,"config":{}}' } : { status: 404, contentType: 'application/json', body: '{}' }));
    if (state) await pg.addInitScript((o) => { try { if (!sessionStorage.getItem('sd')) { sessionStorage.setItem('sd', '1'); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); } } catch (e) {} }, state);
    if (vis) await pg.addInitScript((v) => { window.BIRJIS_VIS = v; }, vis);
    await pg.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"&&typeof bwClose==="function"', null, { timeout: 60000 }); await pg.waitForTimeout(1000);
    await pg.evaluate((l) => { try { if (BW.open) bwClose(); } catch (e) {} if (l === 'en') ilSetLang('en'); }, lang); await pg.waitForTimeout(400); return { c, pg, errs }; };

  const run = async (srv, name, w, lang) => { const T = `${name} ${lang} ${w}px`, { c, pg, errs } = await page(srv, w, lang, OLD), full = name === 'claude';
    // nothing deleted, nothing moved
    const all = await pg.evaluate((BK) => BK.flatMap((k) => LESSONS[k].map((l, i) => k + ':' + i + '|' + l.ar)), BOOKS);
    ok(all.length === 274 && all.join('\n') === LIB.map((h) => h.b + ':' + h.i + '|' + h.ar).join('\n'), `${T}: all 274 lessons are in the page, each at its own place (${all.length})`);
    // counts
    const N = await pg.evaluate((H) => { const lib = Object.keys(LESSONS).filter((k) => LBOOK[k].ac !== 'c172'); return { off: H.filter((k) => { const p = k.split(':'); return lesOn(p[0], +p[1]); }), sum: lib.reduce((a, k) => a + lesN(k), 0), tot: totalLessons(), st: dlStats().lessons, c7: ['c7e', 'c7p'].reduce((a, k) => a + LESSONS[k].filter((l, i) => c7lShown(k, i)).length, 0), done: totalDone() }; }, HID);
    ok(!N.off.length && N.sum === SHOW && N.tot === SHOW + N.c7 && N.st === N.tot, `${T}: ${SHOW} library lessons count, on Home, in the header and in the journey ${JSON.stringify(N)}`);
    ok(N.done === 2, `${T}: the done count has the 2 shown lessons of the 5 done ones (${N.done})`);
    // the list of every book: only shown lessons, numbered 1..n, and previous / next walk them
    await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(500);
    const at = await pg.evaluate(() => LRN.book + ':' + LRN.i); ok(!HID.includes(at) && at.split(':')[0] === (LIB.some((h) => h.b === first.split(':')[0] && !HID.includes(h.b + ':' + h.i)) ? first.split(':')[0] : at.split(':')[0]), `${T}: the saved last lesson is hidden (${first}): the nearest shown one of its book opens (${at})`);
    const tiles = await pg.evaluate(() => [...document.querySelectorAll('.lrn [data-book]')].map((x) => [x.dataset.book, x.querySelector('.lbn').textContent, x.querySelector('em').textContent])); const sb = BOOKS.filter((k) => LIB.some((h) => h.b === k && !HID.includes(k + ':' + h.i)));
    ok(tiles.filter((t) => !/^c7/.test(t[0])).map((t) => t[0]).sort().join() === [...sb].sort().join(), `${T}: a tile for every book with a shown lesson (${tiles.length})`);
    const bad = await pg.evaluate(([bs, H]) => { const out = []; for (const k of bs) { const L = LESSONS[k].map((l, i) => i).filter((i) => !H.includes(k + ':' + i)); lrnOpen(k, L[0], false); const pills = [...document.querySelectorAll('#lIdx [data-li]')];
      if (pills.map((x) => +x.dataset.li).join() !== L.join()) out.push(k + ' list'); const num = pills.map((x) => x.querySelector('span').textContent); if (num.some((t, j) => t !== '✓' && t !== String(j + 1))) out.push(k + ' numbers ' + num.slice(0, 4));
      const walk = [L[0]]; for (let g = 0; g < 40; g++) { const x = document.querySelector('#lArt [data-nav="1"]'); if (!x) break; if (x.disabled) break; const p = LRN.i; lrnClick({ target: x, preventDefault() {} }); if (LRN.i === p) break; walk.push(LRN.i); }
      if (document.querySelector('#lArt [data-nav="1"]') && walk.join() !== L.join()) out.push(k + ' next ' + walk.length + '/' + L.length); } return out; }, [sb, HID]);
    ok(!bad.length, `${T}: each book lists, numbers and walks its shown lessons ${JSON.stringify(bad)}`);
    if (full) { const h = await pg.evaluate((k) => { const L = LESSONS[k].map((l, i) => i).filter((i) => lesOn(k, i)); lrnOpen(k, L[L.length - 1], false); return [(document.querySelector('#lArt .lhd .status') || {}).textContent || '', L.length]; }, sb[0]); ok((h[0].match(/\d+/g) || []).slice(0, 2).join() === [h[1], h[1]].join(), `${T}: the lesson's head counts the shown lessons «${h[0]}»`); }
    // links, search, Meyslon, quizzes, review, plan
    const tag = await pg.evaluate((k) => { aiGo('lesson:' + k); return LRN.book + ':' + LRN.i; }, other); ok(!HID.includes(tag), `${T}: a link to a hidden lesson (${other}) opens a shown one (${tag})`);
    const sr = await pg.evaluate((H) => { const q = H.map((k) => { const p = k.split(':'); return LESSONS[p[0]][+p[1]].ar; }), out = []; q.forEach((t, j) => { (lrnSearch(t) || []).forEach((e) => { if (H.includes(e.b + ':' + e.i)) out.push(e.b + ':' + e.i); }); (ailSearch(t) || []).forEach((r) => { const d = r.d || r; if (d && d.k === 'lesson' && H.includes(d.id)) out.push('ai ' + d.id); }); }); return [...new Set(out)]; }, HID);
    ok(!sr.length, `${T}: neither the search nor Meyslon finds a hidden lesson ${JSON.stringify(sr.slice(0, 5))}`);
    const Q = await pg.evaluate((H) => { MYAS_POOL = null; const pool = myAsPool().filter((x) => H.includes(x.b + ':' + x.i)).length; revStart('rand'); const rand = REV.q.filter((k) => H.includes(k.split(':').slice(0, 2).join(':'))).length; REV.q = []; REV.done = false; return { pool, rand, due: srsDue().length, open: srsOpen().length, near: nextLessons(400).filter((x) => H.includes(x.join(':'))).length }; }, HID);
    ok(!Q.pool && !Q.rand && !Q.due && !Q.open && !Q.near, `${T}: no question and no plan from a hidden lesson ${JSON.stringify(Q)}`);
    // my journey: the star of a hidden lesson is not shown, its note keeps its text under a neutral title
    await pg.evaluate('setTab("dash")'); await pg.waitForTimeout(300);
    const D = await pg.evaluate((k) => { const p = k.split(':'), t = LESSONS[p[0]][+p[1]].ar, d = document.querySelector('.dash'); return { note: d.querySelector('.dnotes') ? d.querySelector('.dnotes').textContent.includes('ملاحظة قديمة على درس') : false, title: d.textContent.includes(t), open: !!d.querySelector(`[data-dgo="${k}"]`) }; }, first);
    ok(D.note && !D.title && !D.open, `${T}: a note on a hidden lesson keeps its text, with no title and no way in ${JSON.stringify(D)}`);
    const kept = await pg.evaluate((K) => K.map((k) => localStorage.getItem(k)), ['atlas-lrn-done', 'atlas-fav', 'atlas-notes', 'atlas-srs']);
    ok(kept.join('|') === ['atlas-lrn-done', 'atlas-fav', 'atlas-notes', 'atlas-srs'].map((k) => OLD[k]).join('|'), `${T}: the saved progress, stars, notes and review box are as they were`);
    ok(!errs.length, `${T}: no error ${JSON.stringify(errs.slice(0, 3))}`); await c.close(); };
  for (const [srv, name] of [[S1, 'site'], [S2, 'claude']]) { await run(srv, name, 390, 'ar'); await run(srv, name, 1280, 'en'); }
  { const { c, pg, errs } = await page(S2, 1280, 'ar', OLD, ['a380', 'b747', 'b737', 'c172']); const R = await pg.evaluate((BK) => ({ n: BK.reduce((a, k) => a + lesN(k), 0), done: totalDone() }), BOOKS); await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(400); const at = await pg.evaluate(() => LRN.book + ':' + LRN.i);
    ok(R.n === 274 && R.done === done.length && at === first && !errs.length, `with the airliners back on, all 274 show, with their progress, and the last lesson is ${first} ${JSON.stringify([R, at])}`); await c.close(); }
  await b.close(); S1.close(); S2.close(); console.log(fails.length ? `hidden_lessons: ${fails.length} of ${n} FAILED` : `hidden_lessons: ${n} checks OK (${HID.length} hidden, ${SHOW} shown)`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
