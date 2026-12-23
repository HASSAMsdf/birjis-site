// the faults of the UI tour (docs/UI-FAULTS.md) stay fixed: each block names the fault it guards. After `npm run build` and
// `node tools/pages/review_book.mjs`. usage: node tests/ui_faults_test.js [site|app|flight]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname), only = process.argv[2] || process.env.UI_PART || '';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.bin': 'application/octet-stream' };
const serve = (dir) => new Promise((done) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(dir, p); if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => done(s)); });
(async () => {
  const fails = [], ok = (c, m) => { console.log(c ? 'ok  ' : 'FAIL', m); if (!c) fails.push(m); };
  const sS = await serve(path.join(ROOT, 'dist/site')), sC = await serve(path.join(ROOT, 'dist/claude')), S = `http://127.0.0.1:${sS.address().port}`, C = `http://127.0.0.1:${sC.address().port}`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // api: 'dead' = every call to the server fails (no internet), 'signin' = only the sign-in call fails; else a visitor
  const open = async (url, w = 390, h = 844, api = '') => { const mob = w < 900, cx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob, reducedMotion: 'reduce' }), pg = await cx.newPage(); pg.setDefaultTimeout(60000); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(String(e).slice(0, 200)));
    await pg.route('**/api/**', (r) => (api === 'dead' || !/auth\/me/.test(r.request().url()) ? r.abort() : r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":null,"config":{}}' })));
    await pg.goto(url, { waitUntil: 'load' }); return pg; };
  const shut = async (pg, name) => { ok(!pg.errs.length, `${name}: no script error ${pg.errs.join(' ')}`); await pg.context().close(); };
  const site = async () => {
    const { inline } = await import(path.join(ROOT, 'site/v2/render.mjs')), html = (t) => inline(t);
    ok(html('طائرة 172S بمحرك') === 'طائرة <bdi>172S</bdi> بمحرك' && /<bdi>14 CFR 21\.31<\/bdi>/.test(html('حسب 14 CFR 21.31 للطراز')) && /<bdi>100LL<\/bdi>/.test(html('وقود 100LL أزرق')) && html('في 2017 صار') === 'في 2017 صار', 'text: a name that starts with digits is kept whole (172S, 14 CFR 21.31, 100LL)');
    let pg = await open(S + '/c172/parts/');
    const find = async (q) => { await pg.fill('#q', q); return pg.evaluate(() => ({ vis: [...document.querySelectorAll('.items li')].filter((l) => l.checkVisibility()).length, hit: [...document.querySelectorAll('.items li')].filter((l) => !l.hidden).length, open: document.querySelectorAll('.mod[open]').length, out: document.querySelector('.qout').textContent.trim() })); };
    const base = await pg.evaluate(() => document.querySelectorAll('.mod[open]').length), a = await find('مروحه'), a2 = await find('مُروحة'), none = await find('قققق'), back = await find('');
    ok(a.hit > 0 && a.vis === a.hit && a2.hit === a.hit && /نتي?ج|نتائج/.test(a.out), `parts search: what is found is seen, in closed units too, with or without marks (${a.vis} of ${a.hit}, «${a.out}»)`);
    ok(none.hit === 0 && /لا توجد نتيجة/.test(none.out) && back.open === base && back.hit === 100 && !back.out, 'parts search: nothing found says so; an emptied box puts the list back');
    await shut(pg, 'parts list');
    pg = await open(S + '/c172/lessons/'); await pg.fill('#q', 'الرحلة');
    const l = await pg.evaluate(() => { const btn = document.querySelector('.qout button'); if (!btn) return { txt: document.querySelector('.qout').textContent }; btn.click(); return { txt: btn.textContent, tab: document.querySelector('.tabs [aria-selected=true]').dataset.for, vis: [...document.querySelectorAll('.items li')].filter((x) => x.checkVisibility()).length }; });
    ok(l.tab === 'pilot' && l.vis > 0, `lessons search: matches of the other track are offered and open there ${JSON.stringify(l)}`); await shut(pg, 'lessons list');
    pg = await open(S + '/account/', 390, 844, 'signin'); await pg.waitForSelector('#si'); await pg.fill('#si [name=email]', 'a@example.com'); await pg.fill('#si [name=password]', 'xxxxxxxx'); await pg.click('#si [value=login]'); await pg.waitForFunction(() => document.querySelector('#siOut').textContent.length > 3, null, { timeout: 8000 }).catch(() => {});
    ok(/لا يوجد اتصال/.test(await pg.textContent('#siOut')), 'account: a sign-in with no connection says so'); ok(!/Google/.test(await pg.textContent('#account')) , 'account: Google is not named while its sign-in is off'); await shut(pg, 'account');
    pg = await open(S + '/account/', 390, 844, 'dead'); await pg.waitForSelector('#account button'); ok(/أعد المحاولة/.test(await pg.textContent('#account button')), 'account: with no internet there is a way to try again'); await shut(pg, 'account offline');
    pg = await open(S + '/contact/'); ok(!/يضيف المالك/.test(await pg.textContent('body')), 'contact: no note meant for the owner is shown'); await shut(pg, 'contact');
    pg = await open(S + '/c172/#viewer'); await pg.waitForFunction('window.__v3d'); await pg.waitForTimeout(500);
    const pick = async (sel, val) => { await pg.click('.vbar [data-a=more]'); await pg.selectOption(`[data-s=${sel}]`, val); await pg.waitForTimeout(900); };
    await pick('pick', 'spinner'); const f = await pg.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(), t = r('.vlabel'), c = r('.vcard'), s = r('.vstage'); return { more: document.querySelector('.vmore').hidden, top: Math.round(t.top - s.top), label: Math.round(t.bottom - s.top), card: Math.round(c.top - s.top), in: t.left >= s.left - 1 && t.right <= s.right + 1 && t.width > 10 }; });
    ok(f.more && f.in && f.top >= 0 && f.label <= f.card + 1, `viewer 390px: the chosen part and its name stand above its card, the menu closed ${JSON.stringify(f)}`);
    await pg.evaluate(() => document.querySelector('.vcard .x').click()); await pg.click('.vbar [data-a=more]'); const tv = await pg.evaluate(() => document.querySelector('[data-s=tour]').options[1].value); await pg.selectOption('[data-s=tour]', tv); await pg.waitForTimeout(700);
    const t = await pg.evaluate(() => ({ more: document.querySelector('.vmore').hidden, tour: !document.querySelector('.vtour').hidden, dead: [...document.querySelectorAll('.vtour a')].map((x) => x.getAttribute('href')) }));
    ok(t.more && t.tour, 'viewer 390px: a tour closes the menu that covered it'); for (const h of t.dead) ok(fs.existsSync(path.join(ROOT, 'dist/site', h, 'index.html')), `viewer: the tour's lesson link opens a page (${h})`);
    await shut(pg, 'viewer');
  };
  const app = async () => {
    const ready = async (w, h) => { const pg = await open(C + '/index.html', w, h); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"&&typeof GL!=="undefined"'); await pg.evaluate(() => { try { BW.open && bwClose(); } catch (e) {} }); await pg.waitForTimeout(800); return pg; };
    let pg = await ready(390, 844); await pg.evaluate('setTab("parts")'); await pg.waitForFunction(() => { const i = document.querySelector('.uiCard img'); return i && i.complete && i.naturalWidth; }); await pg.waitForTimeout(600);
    const cut = await pg.evaluate(() => [...document.querySelectorAll('.uiTh')].filter((b) => { const i = b.querySelector('img'); if (!i) return false; const x = i.getBoundingClientRect(), y = b.getBoundingClientRect(); return x.bottom > y.bottom + 1 || x.top < y.top - 1; }).length); ok(cut === 0, `parts list: no small picture is cut (${cut})`);
    ok(await pg.evaluate(() => ![...document.querySelectorAll('[data-uisys]')].some((x) => x.dataset.uisys === 'hyd')) || await pg.evaluate(() => Object.values(PARTS).some((p) => p.only === 'c172' && p.sys === 'hyd')), 'parts list: no filter that can only answer with an empty list');
    await pg.evaluate(() => document.querySelector('[data-uitog=fav]').click()); await pg.waitForTimeout(300); ok(/لا توجد قطع في المفضلة بعد/.test(await pg.textContent('#uiPB')), 'parts list: empty favourites say what to do');
    await pg.evaluate(() => { document.querySelector('[data-uiclear]').click(); const q = document.getElementById('uiPq'); q.value = 'مروحة'; q.dispatchEvent(new Event('input', { bubbles: true })); }); await pg.waitForTimeout(500); const cnt = await pg.textContent('#uiPB h3'); ok(!/^([3-9]|10) نتيجة/.test(cnt), `parts search: the count follows the Arabic number rules («${cnt}»)`);
    const spin = await pg.evaluate(async () => { GL.setAnim('c7_propeller', .5); await new Promise((r) => setTimeout(r, 1200)); const q = []; GL.scene && GL.scene.traverse((o) => { if (o.isMesh && o.userData && o.userData.id === 'c7_propeller') q.push(o.rotation.x + o.rotation.y + o.rotation.z); }); GL.setAnim('c7_propeller', 0); return q; });
    if (spin.length > 1) ok(Math.max(...spin) - Math.min(...spin) < 1e-6, `propeller: blades and red tips turn by one angle (${spin.length} shapes)`);
    await pg.evaluate('setTab("fx")'); const out = await pg.evaluate(() => [...document.querySelectorAll('.ficon svg')].filter((s) => s.getBoundingClientRect().bottom > s.parentElement.getBoundingClientRect().bottom + 1).length); ok(out === 0, `fasteners: every drawing stays in its box (${out} out)`);
    await pg.evaluate('setTab("spec")'); const sp = await pg.evaluate(() => { const w = document.querySelector('.tablewrap'); return [w.scrollWidth, w.clientWidth]; }); ok(sp[0] <= sp[1] + 1, `specifications 390px: the source column is whole (${sp})`);
    await pg.evaluate('setTab("amm")'); await pg.evaluate(() => { for (const x of document.querySelectorAll('[data-av]')) { x.click(); if (document.querySelector('[data-ata]')) break; } document.querySelector('[data-ata="32"]').click(); }); await pg.waitForTimeout(500);
    const am = await pg.evaluate(() => { const r = document.querySelector('#ataOut').getBoundingClientRect(); return [Math.round(r.top), innerHeight]; }); ok(am[0] > 0 && am[0] < am[1] - 80, `maintenance manual: the parts of a chapter come into sight (${am})`);
    await pg.evaluate('setTab("home")'); await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(500); ok(!/[\u0600-\u06ff]/.test(await pg.textContent('.secv2')), 'home: the Cessna card follows the language'); await shut(pg, 'app 390px');
    pg = await ready(1280, 800); await pg.evaluate('ilSetLang("en");setTab("parts")'); await pg.waitForTimeout(800); await pg.evaluate('select("c7_elevator")'); await pg.waitForTimeout(700);
    const cd = await pg.evaluate(() => { const c = document.getElementById('card'), v = c.closest('.view').getBoundingClientRect(), r = c.getBoundingClientRect(), i = c.querySelector('.cfig img'), g = c.querySelector('.cfig').getBoundingClientRect(); return { dir: getComputedStyle(c).direction, left: r.left - v.left < v.right - r.right, img: !i || i.getBoundingClientRect().bottom <= g.bottom + 1 }; });
    ok(cd.dir === 'ltr' && cd.left && cd.img, `part card in English reads left to right, at its place, its picture whole ${JSON.stringify(cd)}`); await shut(pg, 'app 1280px');
  };
  const flight = async () => {
    let pg = await open(C + '/flight.html#missions'); await pg.waitForSelector('#flight h2'); await pg.waitForTimeout(700);
    const hd = await pg.evaluate(() => { const h = document.querySelector('.rv-top').getBoundingClientRect(), x = document.querySelector('#flight button, #flight a').getBoundingClientRect(); return [Math.round(h.bottom), Math.round(x.top)]; }); ok(hd[1] >= hd[0], `missions 390px: the back button stands below the header (${hd})`); await shut(pg, 'missions');
    pg = await open(C + '/flight.html#cockpit', 844, 390); await pg.waitForFunction('window.__flight&&window.__flight.ready'); await pg.waitForTimeout(500);
    for (const m of ['quiz', 'check', 'sim', 'fail']) { const y = await pg.evaluate((k) => { document.querySelector(`.fl-mtabs [data-m=${k}]`).click(); return new Promise((r) => setTimeout(() => { const x = document.querySelector('.fl-modebox').getBoundingClientRect(); r(Math.round(innerHeight - x.top)); }, 250)); }, m); ok(y > 90, `cockpit on a phone on its side: the mode «${m}» opens in sight (${y} px of it)`); }
    await shut(pg, 'cockpit 844x390');
  };
  for (const [k, f] of Object.entries({ site, app, flight })) if (!only || only.split(',').includes(k)) await f();
  await b.close(); sS.close(); sC.close(); console.log(fails.length ? `UI FAULTS FAILED: ${fails.length}` : 'UI FAULTS OK'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
