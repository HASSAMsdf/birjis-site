// Regression test of the CURRENT features (docs/REGRESSION.md), run before and after every v2 change.
// It covers what tests/smoke.js does not: the viewer toolbar, view angles, environments, paint, the part card tabs,
// aircraft switching, a lesson and its quiz, the glossary search, saved progress written by older versions (localStorage keys),
// the notebook database, every old storage key and a notebook page seeded before the first load and read back after a reload (R011),
// the Cessna 172 as the fourth aircraft (the selector, the Home cards' «افتح في التطبيق», /c172/ and back,
// ?ac=&tab=, its part card per account, its lessons per account (/api/lesson/1), its cockpit per account and the cockpit deep link) and the sign-in gate. With --shots DIR it also saves screenshots
// (390x844 and 1440x900) of the main screens: `node tests/regression.js --shots docs/screenshots/before`.
// usage: node tests/regression.js [--shots DIR]     (after ./build.sh && python3 tools/mksite.py)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const CNT = require('./lib/counts.cjs');
const ROOT = path.dirname(__dirname), SITE = process.env.SMOKE_SITE || ROOT + '/dist/site';
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const si = process.argv.indexOf('--shots'), SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : '';
const ME = { user: { email: 't@example.com', name: '', paidUntil: 0, active: false, admin: false, google: false, password: true }, config: {} };
const PAY = /\$|سنوياً|بالشهر|اشترك|اشتراك|مشترك|زين كاش|per year/;   // sections open with a code only (the owner, 2026-12-22): no price, no subscription
const { LOD_PROBE } = require('./lib/lod_probe.cjs');   // lesson of the day, the plan and the journey vs the Cessna lessons this copy shows
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; let f = path.join(SITE, p);
    if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const URL = `http://127.0.0.1:${srv.address().port}/`;
  const b = require('./lib/all_aircraft.cjs')(await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }));   // with the hidden airliners too
  const fails = [], oks = []; const ok = (c, m) => (c ? oks : fails).push(m);
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [w, h, dev] of [[390, 844, 'mobile'], [1440, 900, 'desktop']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push('page error: ' + String(e).slice(0, 200))); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    pg.on('request', q => { if (/\/api\/lesson\//.test(q.url())) errs.push('asked for a Cessna lesson this deploy does not publish: ' + q.url().slice(-40)); });
    await pg.route('**/api/auth/me', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ME) }));
    await pg.route('**/api/**', r => r.request().url().includes('/api/auth/me') ? r.fallback() : r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
    await pg.route('**/api/progress', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));   // /c172/ (common.js) syncs a signed-in student's journey
    // saved progress written by older versions: must keep loading
    await pg.addInitScript(() => { try { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');
      localStorage.setItem('atlas-lrn', JSON.stringify({ b: Object.keys({}).length ? '' : 'x', i: 0 })); localStorage.setItem('atlas-lastpart', 'engine');
      localStorage.setItem('atlas-fav', '["engine"]'); localStorage.setItem('atlas-theme', 'dark'); localStorage.setItem('atlas-days', '{"2026-11-01":1}'); } } catch (e) {} });
    const shot = async name => { if (SHOTS) await pg.screenshot({ path: `${SHOTS}/${dev}-${name}.png` }); };
    const T = `${dev} ${w}px`;
    try {
      await pg.goto(URL, { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"', null, { timeout: 30000 }); await pg.waitForTimeout(2000);
      ok(await pg.evaluate('document.documentElement.getAttribute("data-theme")==="dark"||document.body.className.includes("dark")||localStorage.getItem("atlas-theme")==="dark"'), `${T}: saved theme key still read`);
      // the Home parts tiles count the parts of the aircraft the app shows (partShown): the airliners' 234 and the Cessna's 100 with this test's list
      const pc = await pg.evaluate('[...document.querySelectorAll("[data-uicnt]")].filter(b=>b.nextElementSibling&&b.nextElementSibling.textContent.trim()==="قطعة").map(b=>b.dataset.uicnt)');
      const all = String(234 + JSON.parse(fs.readFileSync(path.join(__dirname, '../content/catalog/parts.json'), 'utf8')).parts.length);   // the three airliners' 234 parts and the Cessna's catalogue
      ok(pc.length > 0 && pc.every(v => v === all), `${T}: Home parts tiles say ${all} (${pc.join(',')})`);
      // the lessons and books tiles keep the library's numbers on a production build: the Cessna books (186l) are drafts here, so this
      // deploy shows none of their lessons (AMENDMENTS B5, PLAN D17)
      const lt = await pg.evaluate('["درس","كتاباً"].map(w=>[...document.querySelectorAll("[data-uicnt]")].filter(b=>b.nextElementSibling&&b.nextElementSibling.textContent.trim()===w).map(b=>b.dataset.uicnt))');
      ok(lt[0].length > 0 && lt[0].every(v => v === '274') && lt[1].length > 0 && lt[1].every(v => v === '14'), `${T}: Home lessons and books tiles say 274 and 14 (${JSON.stringify(lt)})`);
      // the Cessna books come after the 14 library books, so every walk of the books (the Claude copies' first 25, lesson of the day) meets the library first
      const bk = await pg.evaluate('({k:Object.keys(LESSONS), l:Object.keys(LBOOK), n:[LESSONS.c7e.length,LESSONS.c7p.length], ac:[LBOOK.c7e.ac,LBOOK.c7p.ac], st:dlStats()})');
      ok(bk.k[0] === 'itf' && bk.k.join() === 'itf,foa,rds,mof,str,fsc,aaf,ast,sse,tof,asy,prf,nav,mnt,c7e,c7p' && bk.l.join() === bk.k.join() && bk.n.join() === [CNT.ENG, CNT.PIL].join() && bk.ac.join() === 'c172,c172' && bk.st.lessons === 274 && bk.st.books === 14,
        `${T}: Object.keys(LESSONS)[0] is "itf", the 14 library books first, then the two Cessna books; dlStats() still 274 / 14 ${JSON.stringify([bk.k.slice(-3), bk.n, bk.st])}`);
      // lesson of the day, the daily plan and the journey: no Cessna lesson here (all drafts), and the same picks as before the Cessna books
      const lod = await pg.evaluate(LOD_PROBE);
      ok(!lod.bad.length && lod.same === 730 && !lod.c7.length && !lod.planBad.length && !lod.planC7.length && lod.dash === 0, `${T}: lesson of the day (730 days), the daily plan and the journey never land on a Cessna lesson under review, and keep the library's picks ${JSON.stringify(lod).slice(0, 300)}`);
      await shot('01-home');
      // aircraft switching
      // (a model is built on the main thread on its first pick, the Cessna's too: wait for it, not a fixed time)
      for (const ac of ['b737', 'b747', 'c172', 'a380']) { await pg.evaluate(`document.querySelector('[data-ac="${ac}"]').click()`); const got = await pg.waitForFunction(`S.ac===${JSON.stringify(ac)}`, null, { timeout: 30000 }).then(() => true, () => false); await pg.waitForTimeout(800); ok(got, `${T}: aircraft ${ac} selected`); }
      await pg.evaluate('setTab("parts")'); await pg.waitForTimeout(1200); await shot('02-viewer');
      // toolbar
      for (const id of ['bExplode', 'bXray', 'bFlow', 'bPlayAll']) {
        const before = await pg.evaluate(`document.getElementById(${JSON.stringify(id)}).getAttribute("aria-pressed")`);
        await pg.evaluate(`document.getElementById(${JSON.stringify(id)}).click()`); await pg.waitForTimeout(900);
        const after = await pg.evaluate(`document.getElementById(${JSON.stringify(id)}).getAttribute("aria-pressed")`);
        ok(before !== after, `${T}: toolbar ${id} toggles (${before} -> ${after})`);
        if (id === 'bExplode') await shot('03-exploded');
        await pg.evaluate(`document.getElementById(${JSON.stringify(id)}).click()`); await pg.waitForTimeout(500);
      }
      await pg.evaluate('document.getElementById("bReset").click()'); await pg.waitForTimeout(500); ok(true, `${T}: reset clicked`);
      for (const id of ['bView', 'bEnv', 'bLivery']) { const n = await pg.evaluate(`(()=>{const b=document.getElementById(${JSON.stringify(id)}); if(!b) return -1; b.click(); return document.querySelectorAll('[role="menuitem"],[role="menuitemradio"],.menu button,.pop button').length})()`); ok(n !== -1, `${T}: ${id} present (menu items ${n})`); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); }
      // part card and its tabs
      await pg.evaluate('select(Object.keys(PARTS).filter(id=>partVisible(id))[2])'); await pg.waitForTimeout(900);
      ok(await pg.evaluate('!document.getElementById("card").hidden'), `${T}: part card opens`); await shot('04-part-card');
      const cb = await pg.evaluate('[...document.querySelectorAll("#card button")].map(b=>b.textContent.trim())');
      for (const want of ['فكّ القطعة', 'تشغيل الحركة', 'اسأل ميسلون']) ok(cb.some(t => t.includes(want)), `${T}: part card button «${want}»`);
      ok(cb.length >= 6, `${T}: part card has its buttons and related parts (${cb.length})`);
      await pg.evaluate('(document.querySelector("#card .uiGrab")||{click(){}}).click()'); await pg.waitForTimeout(700); await shot('04b-part-details');
      // learn: a lesson
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(1200); await shot('05-learn');
      ok(await pg.evaluate('(document.getElementById("tp")||document.body).innerText.length>200'), `${T}: lessons area has content`);
      // the Cessna books: their own group after the library's; in production every Cessna lesson is a draft, so its title shows with
      // «الدرس قيد المراجعة», no code button and no request (never fetch an id that is not in the birjis-c7l meta: AMENDMENTS B6)
      const lg = await pg.evaluate('({g:[...document.querySelectorAll("#tp .lgh")].map(h=>h.textContent.trim()), b:[...document.querySelectorAll("#tp .lbk")].map(x=>x.dataset.book)})');
      ok(lg.g[lg.g.length - 1] === 'سيسنا 172' && lg.g.length === 3 && lg.b.slice(-2).join() === 'c7e,c7p' && lg.b.length === 16, `${T}: the Lessons tab lists the group «سيسنا 172» after the library's, with its two books last ${JSON.stringify(lg)}`);
      for (const [b7, i7] of [['c7e', 0], ['c7e', 1], ['c7p', 0]]) {
        await pg.evaluate(`lrnOpen("${b7}",${i7},false)`); await pg.waitForTimeout(300);
        const a7 = await pg.evaluate(`({t:document.querySelector("#lArt").innerText, buy:!!document.querySelector("#lArt [data-accode]"), h:(document.querySelector("#lArt h3")||{}).textContent, want:LESSONS["${b7}"][${i7}].ar, st:c7State("lesson",LESSONS["${b7}"][${i7}].id)})`);
        ok(a7.st === 'review' && a7.h === a7.want && /الدرس قيد المراجعة/.test(a7.t) && /الوحدة/.test(a7.t) && !a7.buy, `${T}: ${b7}:${i7} (production, a draft) shows its title, its module and «الدرس قيد المراجعة», with no code button ${JSON.stringify(a7.t.slice(0, 90))}`);
      }
      await pg.evaluate('lrnOpen("itf",0,false)'); await pg.waitForTimeout(300);
      // glossary search
      await pg.evaluate('setTab("gloss")'); await pg.waitForTimeout(800);
      const gl = await pg.evaluate('(()=>{const i=document.querySelector("#tp input[type=search],#tp input"); if(!i) return -1; i.value="flap"; i.dispatchEvent(new Event("input",{bubbles:true})); return 1})()'); ok(gl === 1, `${T}: glossary search box`);
      await pg.waitForTimeout(400); await shot('06-glossary');
      for (const t of ['ckpt', 'fly', 'amm', 'lab', 'sim', 'notes', 'ask', 'dash', 'review', 'books']) { await pg.evaluate(`setTab(${JSON.stringify(t)})`); await pg.waitForTimeout(700); ok(await pg.evaluate(`S.tab===${JSON.stringify(t)}&&!CK3.on`), `${T}: section ${t} opens`); if (['ckpt', 'fly', 'ask', 'notes'].includes(t)) await shot('07-' + t); }
      // Cessna 172: the fourth aircraft of the app's own selector (no separate «Cessna 172» button, no jump to another page); the
      // v2 section pages /c172/ (the new viewer with the 100 named parts, the engineer and pilot lessons) stay one link away on the
      // section-1 Home card
      const seg = await pg.evaluate('[...document.querySelectorAll(".top .seg button")].map(b=>b.dataset.ac)');
      ok(JSON.stringify(seg) === '["a380","b747","b737","c172"]' && await pg.evaluate('!document.getElementById("c7Btn")'), `${T}: the selector has four aircraft, the 172 last, and no separate Cessna button ${JSON.stringify(seg)}`);
      await pg.evaluate('setTab("parts")'); await pg.waitForTimeout(500);
      await pg.click('.top .seg [data-ac="c172"]'); await pg.waitForFunction('S.ac==="c172"', null, { timeout: 30000 }); await pg.waitForTimeout(1200);
      const c7 = await pg.evaluate('({path:location.pathname, pressed:[...document.querySelectorAll(".top .seg [aria-pressed=true]")].map(b=>b.dataset.ac), vis:Object.keys(PARTS).filter(partVisible).length, other:Object.keys(PARTS).filter(partVisible).some(k=>!k.startsWith("c7_")), key:typeof GL!=="undefined"&&GL.dbg()?GL.dbg().key:null})');
      ok(c7.path === '/' && JSON.stringify(c7.pressed) === '["c172"]' && c7.vis === CNT.PARTS && !c7.other && (c7.key === null || c7.key === 'c172'), `${T}: the 172 button picks the Cessna inside the app, with its ${CNT.PARTS} parts ${JSON.stringify(c7)}`);
      await shot('08-c172-app');
      for (const t of ['spec', 'mat', 'learn', 'ckpt', 'fly', 'amm', 'parts']) { await pg.evaluate(`setTab(${JSON.stringify(t)})`); await pg.waitForTimeout(600); ok(await pg.evaluate(`S.tab===${JSON.stringify(t)}&&S.ac==="c172"&&CK3.on===${t === 'ckpt' || t === 'fly'}`), `${T}: with the Cessna picked, section ${t} opens${t === 'ckpt' || t === 'fly' ? ' in the 3D cockpit' : ''}`); }
      await pg.evaluate(`document.querySelector('[data-ac="a380"]').click()`); await pg.waitForTimeout(1200); ok(await pg.evaluate('S.ac==="a380"'), `${T}: back to the A380`);
      // the Home cards: «افتح في التطبيق» first on each card picks its aircraft in the app and opens Parts (card 3 the A380); the
      // section pages stay as a secondary link
      {
        await pg.evaluate('setTab("home")'); await pg.waitForTimeout(800);
        const hc = await pg.evaluate('[...document.querySelectorAll(".secv2c")].map(c=>{const f=c.querySelector(".secv2b>*"); return [f&&f.dataset.secac, f&&f.textContent.trim(), [...c.querySelectorAll("a.btn")].map(a=>a.getAttribute("href"))[0]]})');
        ok(JSON.stringify(hc) === JSON.stringify([['c172', 'افتح في التطبيق', '/c172/'], ['b737', 'افتح في التطبيق', '/b737/'], ['a380', 'افتح في التطبيق', '/a380-b747/']]), `${T}: each Home card opens its aircraft in the app first, then links its section pages ${JSON.stringify(hc)}`);
        await pg.click('.secv2c [data-secac="c172"]'); await pg.waitForFunction('S.ac==="c172"&&S.tab==="parts"', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(800);
        ok(await pg.evaluate('S.ac==="c172"&&S.tab==="parts"&&location.pathname==="/"'), `${T}: section-1 card «افتح في التطبيق» picks the Cessna in the app and opens Parts`);
        await pg.evaluate('setTab("home")'); await pg.waitForTimeout(800);
        await Promise.all([pg.waitForURL((u) => u.pathname === '/c172/', { timeout: 15000 }), pg.click('.secv2c a.btn[href="/c172/"]')]);
        await pg.waitForSelector('#v3d'); await pg.waitForTimeout(1500);
        const hub = await pg.evaluate(() => ({ path: location.pathname, v3d: !!document.querySelector('#viewer #v3d[data-parts]'), parts: JSON.parse(document.querySelector('#v3d').dataset.parts).length,
          eng: !!document.querySelector('.hero a[href="/c172/lessons/#engineer"]'), pil: !!document.querySelector('.hero a[href="/c172/lessons/#pilot"]'), viewer: !!document.querySelector('.hero a[href="#viewer"]'), list: document.querySelectorAll('#viewer details .items li').length }));
        ok(hub.path === '/c172/' && hub.v3d && hub.parts === CNT.PARTS && hub.list === CNT.PARTS, `${T}: the section-1 card's link lands on /c172/ with the 3D viewer of ${CNT.PARTS} parts ${JSON.stringify(hub)}`);
        ok(hub.eng && hub.pil && hub.viewer, `${T}: /c172/ offers the engineer and pilot lessons and the 3D viewer at the top`);
        await shot('08b-c172-hub');
        // the hub's «افتح في التطبيق» comes back to the app with the Cessna picked; ?ac= and ?tab= together open that section of it
        await Promise.all([pg.waitForURL((u) => u.pathname === '/' && u.search === '?ac=c172', { timeout: 15000 }), pg.click('.hero .toolbar a[href="/?ac=c172"]')]);
        await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"&&S.ac==="c172"', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1200);
        ok(await pg.evaluate('S.ac==="c172"&&S.tab==="parts"&&Object.keys(PARTS).filter(partVisible).length===' + CNT.PARTS), `${T}: /c172/ «افتح في التطبيق» → /?ac=c172 opens the app on the Cessna's parts`);
        await pg.goto(URL + '?ac=c172&tab=spec', { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"&&S.ac==="c172"', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1200);
        ok(await pg.evaluate('S.ac==="c172"&&S.tab==="spec"'), `${T}: /?ac=c172&tab=spec opens the Cessna's specifications`);
        // the drawn cockpit stays behind ?flat=1 (the same link without it opens the 3D cockpit: tests/cockpit_shell_test.js), and so does its
        // deep link (186e → 186k c7Cockpit): the Cessna's Cockpit tab on the classic panel, both hotspots lit, the first one's
        // card open (the altimeter is on the classic panel only); then the same hook from an airliner, on the NXi panel
        const CKN = Object.fromEntries(JSON.parse(fs.readFileSync(ROOT + '/content/c172/cockpit.json', 'utf8')).hotspots.map((h) => [h.id, h.name_ar]));
        const ckLit = (ids) => pg.evaluate((ids) => { const h = document.querySelector('#tp .ck7host'), sr = h && h.shadowRoot; if (!sr) return null; const c = sr.querySelector('#ckCard'), sel = (p) => (sr.querySelector(`[data-p="${p}"]`) || {}).getAttribute?.('aria-selected');
          return { ac: S.ac, tab: S.tab, classic: sel('classic'), nxi: sel('nxi'), lit: ids.map((i) => { const k = sr.querySelector(`.hs[data-id="${i}"]`); return k ? k.classList.contains('hl') : null; }), first: (sr.querySelector(`.hs[data-id="${ids[0]}"]`) || { classList: { contains: () => false } }).classList.contains('sel'),
            card: c && !c.hidden ? (c.querySelector('h3') || {}).textContent : '', seen: (() => { const k = sr.querySelector(`.hs[data-id="${ids[0]}"]`), w = sr.querySelector('.ck-svgwrap'); if (!k || !w) return null;
              const q = k.getBoundingClientRect(), r = w.getBoundingClientRect(), x = (q.left + q.right) / 2, y = (q.top + q.bottom) / 2;   // the lit hotspot is inside the (zoomed) panel and the window, under no bar
              return x > r.left && x < r.right && y > r.top && y < r.bottom && x > 0 && x < innerWidth && y > 0 && y < innerHeight && document.elementFromPoint(x, y) === h; })() }; }, ids);
        await pg.goto(URL + '?flat=1&ac=c172&tab=ckpt&hl=altimeter,fuel_selector&panel=classic', { waitUntil: 'load' }); await pg.waitForFunction('typeof S!=="undefined"&&S.ac==="c172"&&S.tab==="ckpt"&&typeof CK7!=="undefined"&&!!CK7.m', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(800);
        let dl = await ckLit(['altimeter', 'fuel_selector']);
        ok(!!dl && dl.classic === 'true' && dl.nxi === 'false' && dl.lit.every((x) => x === true) && dl.first && dl.card === CKN.altimeter && dl.seen, `${T}: /?flat=1&ac=c172&tab=ckpt&hl=altimeter,fuel_selector&panel=classic opens the Cessna cockpit on the classic panel, both lit, the altimeter's card open, the altimeter in view ${JSON.stringify(dl)}`);
        await pg.goto(URL + '?flat=1&ac=c172&tab=ckpt&hl=fuel_selector', { waitUntil: 'load' }); await pg.waitForFunction('typeof S!=="undefined"&&S.ac==="c172"&&S.tab==="ckpt"&&typeof CK7!=="undefined"&&!!CK7.m', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(800);
        dl = await ckLit(['fuel_selector']);   // the lowest device of the panel: the phone's zoomed panel pans to it and the page scrolls to it
        ok(!!dl && dl.lit[0] === true && dl.card === CKN.fuel_selector && dl.seen, `${T}: /?flat=1&ac=c172&tab=ckpt&hl=fuel_selector lands on the fuel selector: lit, its card open, inside the panel and the window ${JSON.stringify(dl)}`);
        await shot('08c-c172-cockpit');
        await pg.evaluate('setAc("a380"); setTab("parts")'); await pg.waitForTimeout(800);
        await pg.evaluate('c7Cockpit("fuel_selector,../x","nxi")'); await pg.waitForTimeout(1200); dl = await ckLit(['fuel_selector']);
        ok(!!dl && dl.ac === 'c172' && dl.tab === 'ckpt' && dl.nxi === 'true' && dl.lit[0] === true && dl.first && dl.card === CKN.fuel_selector && dl.seen, `${T}: c7Cockpit("fuel_selector","nxi") from the A380 opens the Cessna cockpit on the NXi panel with the fuel selector lit, open and in view ${JSON.stringify(dl)}`);
        await pg.evaluate(`document.querySelector('[data-ac="a380"]').click()`); await pg.waitForFunction('S.ac==="a380"', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(800);
      }
      // Meyslon offline tier answers
      await pg.evaluate('setTab("ask")'); await pg.waitForTimeout(600);
      // notebook database
      ok(await pg.evaluate('new Promise(r=>{const q=indexedDB.open("birjis-notes"); q.onsuccess=()=>{r(true); q.result.close()}; q.onerror=()=>r(false)})'), `${T}: notebook database opens`);
      ok(await pg.evaluate('localStorage.getItem("atlas-fav")==="[\\"engine\\"]"'), `${T}: old saved favourites untouched`);
    } catch (e) { fails.push(`${T}: ${String(e).slice(0, 240)}`); }
    errs.forEach(e => fails.push(`${T}: ${e}`)); await ctx.close();
  }
  // R011 (docs/requirements.json): what older versions saved keeps loading. The old keys are seeded before the first load (atlas-*,
  // birjis-*, bw-* in localStorage, and a page in the IndexedDB notebook birjis-notes) and read back by the app, then again after a
  // reload: progress in the lesson index, the note in its own lesson (a library lesson, and a Cessna lesson in review mode: its text is a
  // fixture the test builds from content/, never in src/ or a dist copy), the star, spaced review, the streak and goal, the profile,
  // the points, the language, the welcome keys and the notebook page.
  { const FIX = require('./lib/c7fixture.cjs')(['E001']), NOTE_L = 'ملاحظة قديمة على درس المكتبة', NOTE_C = 'ملاحظة قديمة على درس سيسنا', NB_TXT = 'نص ملاحظة قديمة بالدفتر', BW_LAST = String(Date.now() - 3600e3);
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push('page error: ' + String(e).slice(0, 200))); pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ME) }));
    await pg.route('**/api/**', (r) => r.request().url().includes('/api/auth/me') ? r.fallback() : r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
    // this student has a code for the 737 section, so the library's lessons open (none is free) from the server
    { const LEG1 = JSON.parse(fs.readFileSync(ROOT + '/build/paid/legacy.json', 'utf8')); await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { ...ME.user, ent: { 2: { live: true, forever: true, expires_at: '9999-12-31T00:00:00.000Z' } } }, config: {} }) }));
      await pg.route('**/api/legacy/lesson/**', (r) => { const m = r.request().url().match(/lesson\/([a-z0-9]+)\/(\d+)/), L = LEG1.hand[m[1] + ':' + m[2]]; r.fulfill({ status: L ? 200 : 404, contentType: 'application/json', body: JSON.stringify({ lesson: L, en: (LEG1.en || {})[m[1] + ':' + m[2]] || {} }) }); }); }
    await pg.addInitScript(() => { window.BIRJIS_C172 = { full: true }; });   // review mode: the Cessna lesson's text is the fixture below
    await pg.addInitScript(([NOTE_L, NOTE_C, NB_TXT, BW_LAST]) => { try { if (localStorage.getItem('r011-seeded')) return; localStorage.setItem('r011-seeded', '1');
      const d = new Date(), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), now = Date.now();
      const S = { 'atlas-lrn-done': ['itf:0', 'c7e:0'], 'atlas-lrn': { b: 'foa', i: 0 }, 'atlas-notes': { 'l:foa:0': NOTE_L, 'l:c7e:0': NOTE_C }, 'atlas-fav': ['l:foa:0'],
        'atlas-srs': { 'itf:0:0': { b: 0, due: now - 60e3, w: 1, t: now - 86400e3 } }, 'atlas-days': { [day]: { l: 1, r: 0 } }, 'atlas-goal': 3, 'atlas-theme': 'dark',
        'birjis-profile': { name: 'طالبة', role: 'pilot', since: '2026-01-01' }, 'birjis-xp': { f: 0, l: 240, aw: { 'l:lesson:itf:0': 1 } } };
      Object.keys(S).forEach((k) => localStorage.setItem(k, JSON.stringify(S[k])));
      localStorage.setItem('birjis-lang', 'en'); localStorage.setItem('bw-seen', '1'); localStorage.setItem('bw-last', BW_LAST);
      const q = indexedDB.open('birjis-notes', 1);
      q.onupgradeneeded = () => { const db = q.result; if (!db.objectStoreNames.contains('pages')) db.createObjectStore('pages', { keyPath: 'id' }); if (!db.objectStoreNames.contains('media')) db.createObjectStore('media', { keyPath: 'id' }).createIndex('page', 'page'); };
      q.onsuccess = () => { const db = q.result, tx = db.transaction('pages', 'readwrite'); tx.objectStore('pages').put({ id: 'r011old', title: 'دفتر قديم', t: now, strokes: [], texts: [{ id: 't1', x: 0.1, y: 0.2, w: 0.6, c: '#ffffff', s: 3, v: NB_TXT }], imgs: [], hf: 1, paper: 'lined' }); tx.oncomplete = () => db.close(); };
    } catch (e) {} }, [NOTE_L, NOTE_C, NB_TXT, BW_LAST]);
    const load = async (url) => { await pg.goto(url, { waitUntil: 'load' }); await pg.waitForFunction('typeof lrnOpen==="function"&&typeof S!=="undefined"&&typeof STUDY!=="undefined"', null, { timeout: 30000 }); await pg.waitForTimeout(1500);
      await pg.evaluate((F) => { C7_INLINE.lessons = F; }, FIX); };
    const read = async (T, lang) => {
      const k = await pg.evaluate((lang) => ({ lang: IL.lang, html: document.documentElement.lang, done: ['itf:0', 'c7e:0'].map((x) => LDONE.has(x)), fav: STUDY.fav.has('l:foa:0'), goal: STUDY.goal,
        srs: !!STUDY.srs['itf:0:0'], due: (LESSONS.itf[0].quiz || []).length ? srsDue().includes('itf:0:0') : null, streak: streak(), name: (myProfile() || {}).name, xp: lvLoad().l, aw: !!lvLoad().aw['l:lesson:itf:0'],
        bw: [bwLS('bw-seen', ''), bwLS('bw-last', '')], hi: bwText('ar') }), lang);
      ok(k.lang === lang && k.html === lang, `R011 ${T}: birjis-lang read: the app opens in ${lang} ${JSON.stringify([k.lang, k.html])}`);
      ok(k.done.every(Boolean) && k.fav && k.goal === 3 && k.srs && k.due !== false && k.streak >= 1, `R011 ${T}: atlas-lrn-done, atlas-fav, atlas-goal, atlas-srs and atlas-days read ${JSON.stringify(k).slice(0, 260)}`);
      ok(k.name === 'طالبة' && k.xp >= 240 && k.aw && k.bw[0] === '1' && k.bw[1] === BW_LAST && k.hi.includes('طالبة'), `R011 ${T}: birjis-profile, birjis-xp and the bw-* keys read; the welcome greets by name ${JSON.stringify([k.name, k.xp, k.aw, k.bw, k.hi.slice(0, 80)])}`);
      // progress shown, and each note in its own lesson
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(800);
      const lib = await pg.evaluate(() => ({ at: LRN.book + ':' + LRN.i, note: (document.querySelector('#lArt .lnotebox textarea[data-note="l:foa:0"]') || {}).value || '', open: !!(document.querySelector('#lArt .lnotebox') || {}).open,
        star: (document.querySelector('#lArt [data-star="l:foa:0"]') || { getAttribute: () => '' }).getAttribute('aria-pressed') }));
      await pg.evaluate("lrnOpen('itf',0,false)"); await pg.waitForFunction(() => LESSONS.itf[0].intro !== null && !document.querySelector('#lArt .lpWait'), null, { timeout: 10000 }).catch(() => {});   // its text comes from the server
      lib.pill = await pg.evaluate(() => (LRN.book === 'itf' && document.querySelector('#lIdx [data-li="0"]') || {}).className || '');
      ok(lib.at === 'foa:0' && lib.note === NOTE_L && lib.open && lib.star === 'true' && /dn/.test(lib.pill), `R011 ${T}: atlas-lrn read: the Lessons tab reopens the last lesson foa:0 with its old note and star; itf:0 shows ✓ ${JSON.stringify(lib)}`);
      await pg.evaluate('lrnOpen("c7e",0,false)'); await pg.waitForTimeout(400);
      const c7 = await pg.evaluate(() => ({ st: c7State('lesson', 'E001'), body: !!document.querySelector('#lArt .c7l .lbody'), note: (document.querySelector('#lArt .lnotebox textarea[data-note="l:c7e:0"]') || {}).value || '', pill: (document.querySelector('#lIdx [data-li="0"]') || {}).className || '' }));
      ok(c7.st === 'inline' && c7.body && c7.note === NOTE_C && /dn/.test(c7.pill), `R011 ${T}: the Cessna lesson c7e:0 (review mode) shows ✓ and its old note ${JSON.stringify(c7)}`);
      await pg.evaluate('lrnOpen("foa",0,false)'); await pg.waitForTimeout(200);
      // the notebook page kept in IndexedDB birjis-notes
      await pg.evaluate('setTab("notes")'); await pg.waitForTimeout(1500);
      const nb = await pg.evaluate(() => ({ opts: [...document.querySelectorAll('#nbPick option')].map((o) => o.textContent), txt: [...document.querySelectorAll('#nbBoard .nbT textarea')].map((t) => t.value) }));
      ok(nb.opts.includes('دفتر قديم') && nb.txt.includes(NB_TXT), `R011 ${T}: the old notebook page opens with its text ${JSON.stringify(nb)}`);
    };
    try {
      await load(URL); await read('first load', 'en');
      await pg.evaluate('ilSetLang("ar")'); await pg.waitForTimeout(600);
      await pg.reload({ waitUntil: 'load' }); await pg.waitForFunction('typeof lrnOpen==="function"&&typeof S!=="undefined"&&typeof STUDY!=="undefined"', null, { timeout: 30000 }); await pg.waitForTimeout(1500);
      await pg.evaluate((F) => { C7_INLINE.lessons = F; }, FIX);
      await read('after reload', 'ar');
    } catch (e) { fails.push(`R011: ${String(e).slice(0, 240)}`); }
    errs.forEach((e) => fails.push(`R011: ${e}`)); await ctx.close(); }
  // v2: the airliner library's paid text comes from the server (tools/pages/legacy_split.mjs); a section-2 subscriber gets it, a free user sees the lock
  if (fs.existsSync(ROOT + '/build/paid/legacy.json') && fs.readFileSync(SITE + '/index.html', 'utf8').includes('<meta name="birjis-legacy" content="split">')) {
    const LEG = JSON.parse(fs.readFileSync(ROOT + '/build/paid/legacy.json', 'utf8'));
    const SUB = { 2: { live: true, expires_at: '2027-12-01T00:00:00Z' } }, CES = { 1: { live: true, forever: true, expires_at: '9999-12-31T00:00:00.000Z' } }, PASSES = [['subscriber', SUB], ['Cessna code', CES], ['free user', {}]];   // the Cessna's code opens the library too
    if (Object.keys(LEG.en || {}).length) PASSES.push(['subscriber in English', SUB, 'en']);   // the lesson's English left the page's dictionary and comes with it
    for (const [who, ent, lang] of PASSES) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
      await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { ...ME.user, ent }, config: {} }) }));
      await pg.route('**/api/legacy/lesson/**', (r) => { const m = r.request().url().match(/lesson\/([a-z0-9]+)\/(\d+)/); const L = LEG.hand[m[1] + ':' + m[2]]; r.fulfill({ status: L ? 200 : 404, contentType: 'application/json', body: JSON.stringify({ lesson: L, en: (LEG.en || {})[m[1] + ':' + m[2]] || {} }) }); });
      await pg.goto(URL); await pg.waitForFunction('typeof lrnOpen==="function"&&typeof S!=="undefined"', null, { timeout: 30000 }); await pg.waitForTimeout(1500);
      if (lang === 'en') { await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(1500); }
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(800); await pg.evaluate('lrnOpen(Object.keys(LESSONS)[0],3)'); await pg.waitForTimeout(1500);
      if (ent !== PASSES[2][1]) await pg.waitForFunction('document.querySelector("#lArt").innerText.length>300', null, { timeout: 15000 }).catch(() => {});   // the text comes over the network: a busy machine takes longer
      const st = await pg.evaluate('({intro:Array.isArray(LESSONS[Object.keys(LESSONS)[0]][3].intro), lock:!!document.querySelector("#lArt .acLock"), text:document.querySelector("#lArt").innerText.length})');
      if (ent !== PASSES[2][1]) ok(st.intro && !st.lock && st.text > 300, `v2 ${who}: paid library lesson fetched from the server and shown (${st.text} chars)`);
      if (lang === 'en') { const key = (await pg.evaluate('Object.keys(LESSONS)[0]')) + ':3', want = Object.values((LEG.en || {})[key] || {}).filter((s) => s.length > 40 && !/[<&]/.test(s));
        const txt = await pg.evaluate('document.querySelector("#lArt").innerText.replace(/\\s+/g," ")'), shown = want.filter((s) => txt.includes(s.replace(/\s+/g, ' ').slice(0, 40)));
        ok(want.length && shown.length >= Math.ceil(want.length / 2), `v2 ${who}: the lesson's English came from the server and is shown (${shown.length}/${want.length} long sentences)`); }
      if (ent === PASSES[2][1]) ok(!st.intro && st.lock, `v2 ${who}: paid library lesson locked, its text is not in the page`);
      errs.forEach((e) => fails.push(`v2 ${who}: ${e}`)); if (SHOTS) await pg.screenshot({ path: `${SHOTS}/mobile-09-library-${lang === 'en' ? 'paid-en' : ent === SUB ? 'paid' : 'locked'}.png` }); await ctx.close();
    }
    // the airliners' sub-parts (legacy_split.mjs): their detail left the page. A section-2 subscriber who opens a 737 sub-part gets it from
    // /api/legacy/part/b737/<id> (a failed request says so and «أعد المحاولة» asks again, «جارٍ تحميل…» while it comes, then the card, also
    // in English with the translations that came with it) and sees the lock on the A380 (section 3); a section-1-only subscriber gets the
    // lock of section 2 and nothing is asked
    if (LEG.parts) for (const [who, ent] of [['section 2', SUB], ['section 1 only', { 1: { live: true, expires_at: '2027-12-01T00:00:00Z' } }]]) {
      const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }), pg = await ctx.newPage(), errs = [], asked = [], T = `v2 sub-part ${who}`;
      pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });   // the failed request itself is expected here
      await pg.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
      await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { ...ME.user, ent }, config: {} }) }));
      // the first request fails (network); the next ones wait until the test has seen «جارٍ تحميل…» (open()), so a slow machine cannot skip it
      let down = true, open; const gate = new Promise((o) => (open = o));
      await pg.route('**/api/legacy/part/**', async (r) => { const u = r.request().url().replace(/^[a-z]+:\/\/[^/]+/, ''); asked.push(u); if (down) { down = false; return r.abort('failed'); }
        await gate; const m = u.match(/^\/api\/legacy\/part\/(b737|a380|b747)\/([a-z0-9_]+)$/), D = m && LEG.parts[m[2]];
        r.fulfill({ status: D ? 200 : 404, contentType: 'application/json', headers: { 'cache-control': 'private, no-store' }, body: JSON.stringify(D ? { part: { sum: D.sum, comps: D.comps, fast: D.fast, insp: D.insp }, en: (LEG.parts_en || {})[m[2]] || {} } : { error: 'not_found' }) }); });
      try {
        await pg.goto(URL); await pg.waitForFunction('typeof select==="function"&&typeof S!=="undefined"&&ACCT.loaded', null, { timeout: 30000 }); await pg.waitForTimeout(1200);
        await pg.evaluate(() => { setAc('b737'); setTab('parts'); }); await pg.waitForTimeout(1500);
        const id = await pg.evaluate('Object.keys(PARTS).filter((k)=>PARTS[k].parent&&partVisible(k)&&PARTS[k].only==="b737").sort()[0]||""'), D = LEG.parts[id], sq = (t) => String(t).replace(/\s+/g, ' ').trim();
        const card = () => pg.evaluate((k) => ({ sum: document.getElementById('cSum').innerText.replace(/\s+/g, ' ').trim(), comps: document.querySelectorAll('#cComp dt').length, fx: document.querySelectorAll('#cFx .fxrow').length, ins: document.querySelectorAll('#cIns li').length,
          lock: ((l) => (l ? l.textContent.replace(/\s+/g, ' ') + (l.querySelector('[data-accode]') ? ' +code' : '') : ''))(document.querySelector('#cSum .acLock')), retry: !!document.querySelector('#cSum [data-lqretry]'), inPage: PARTS[k].sum }), id);
        ok(!!D && (await pg.evaluate((k) => PARTS[k].sum === null && !PARTS[k].comps.length && !PARTS[k].insp.length, id)), `${T}: the 737 sub-part ${id}'s detail is not in the page (sum null, no components, no inspection points)`);
        const sumIs = (re) => pg.waitForFunction((src) => new RegExp(src).test(document.getElementById('cSum').innerText), re.source, { timeout: 15000 }).catch(() => {});
        await pg.evaluate((k) => select(k), id); await pg.waitForTimeout(600); if (ent === SUB) await sumIs(/تعذّر/);
        let c = await card();
        if (ent === SUB) {
          ok(c.retry && /تعذّر/.test(c.sum) && !c.lock && asked.length === 1, `${T}: a failed request says so and offers «أعد المحاولة» «${c.sum.slice(0, 80)}»`);
          await pg.click('#cSum [data-lqretry]'); await sumIs(/جارٍ تحميل/); c = await card();
          ok(/جارٍ تحميل تفاصيل القطعة/.test(c.sum) && !c.retry && !c.lock, `${T}: «أعد المحاولة» asks again and the card says it is loading «${c.sum}»`);
          open(); await pg.waitForFunction((k) => PARTS[k].sum !== null && !/جارٍ تحميل/.test(document.getElementById('cSum').innerText), id, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(300); c = await card();
          ok(c.sum === sq(D.sum) && c.comps === D.comps.length && c.ins === D.insp.length && c.fx <= D.fast.length && !c.lock && asked.join() === `/api/legacy/part/b737/${id},/api/legacy/part/b737/${id}`,
            `${T}: the detail comes from /api/legacy/part/b737/${id} and is shown (${c.comps} components, ${c.fx} fasteners, ${c.ins} inspection points) ${asked.join(' ')}`);
          await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(1200); await pg.evaluate((k) => select(k), id); await pg.waitForTimeout(900);
          const en = await pg.evaluate((k) => { const h = ilH(ilC(PARTS[k].sum)); return { h, d: IL.d && IL.d[h], shown: document.getElementById('cSum').innerText.replace(/\s+/g, ' ').trim() }; }, id), want = ((LEG.parts_en || {})[id] || {})[en.h];
          ok(!want || (en.d === want && en.shown === sq(want)), `${T}: in English the summary is the translation that came with the detail «${en.shown.slice(0, 60)}»${want ? '' : ' (no moved translation for this one)'}`);
          await pg.evaluate('ilSetLang("ar")'); await pg.waitForTimeout(600);
          // the A380 is section 3: a shared sub-part shows its lock there and is not asked
          const sh = await pg.evaluate('Object.keys(PARTS).filter((k)=>PARTS[k].parent&&!PARTS[k].only).sort()[0]');
          await pg.evaluate(() => { setAc('a380'); setTab('parts'); }); await pg.waitForTimeout(1500); await pg.evaluate((k) => select(k), sh); await pg.waitForTimeout(900);
          const a = await pg.evaluate(() => ({ lock: ((l) => (l ? l.textContent.replace(/\s+/g, ' ') + (l.querySelector('[data-accode]') ? ' +code' : '') : ''))(document.querySelector('#cSum .acLock')), ins: document.querySelectorAll('#cIns li').length }));
          ok(/قسم إيرباص A380 وبوينغ 747/.test(a.lock) && !/737/.test(a.lock) && / \+code$/.test(a.lock) && !PAY.test(a.lock) && !a.ins && asked.length === 2, `${T}: on the A380 a sub-part (${sh}) is locked to section 3 and not asked ${JSON.stringify(a)}`);
        } else ok(/قسم بوينغ 737/.test(c.lock) && !/A380/.test(c.lock) && / \+code$/.test(c.lock) && !PAY.test(c.lock) && !c.comps && !c.ins && c.inPage === null && !asked.length, `${T}: the 737 sub-part is locked to section 2, its detail absent, nothing asked ${JSON.stringify(c)} ${asked.join(' ')}`);
      } catch (e) { fails.push(`${T}: ${String(e).slice(0, 240)}`); }
      errs.forEach((e) => fails.push(`${T}: ${e}`)); if (SHOTS) await pg.screenshot({ path: `${SHOTS}/desktop-09-subpart-${who.replace(/\W+/g, '-')}.png` }); await ctx.close();
    }
    // one section map (186c AC_SEC, 186e SEC_V2): the page's map = content/sections.json, and no price is in the page; the sub-part lock of a
    // student without a code names the section of the aircraft on screen only (737 → section 2, A380 → section 3) with «عندي كود»; a
    // library lesson's lock names all three sections
    { const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }), pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
      await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { ...ME.user, ent: {} }, config: {} }) }));
      try {
        await pg.goto(URL); await pg.waitForFunction('typeof acLockHTML==="function"&&typeof S!=="undefined"&&ACCT.loaded', null, { timeout: 30000 }); await pg.waitForTimeout(1200);
        const SECS = JSON.parse(fs.readFileSync(ROOT + '/content/sections.json', 'utf8'));
        const want = Object.fromEntries(SECS.flatMap((s) => s.aircraft.map((a) => [a, s.id]))), got = await pg.evaluate('({sec:AC_SEC, v2:SEC_V2.map((s)=>({id:s.id,ac:s.ac,keys:Object.keys(s).join()}))})');
        const sorted = (o) => JSON.stringify(Object.entries(o).sort());
        ok(sorted(got.sec) === sorted(want), `sections: the page's AC_SEC = content/sections.json ${sorted(got.sec)}`);
        ok(got.v2.length === SECS.length && got.v2.every((s) => want[s.ac] === s.id && !/usd|iqd|price/i.test(s.keys)), `sections: the page's SEC_V2 = content/sections.json, with no price ${JSON.stringify(got.v2)}`);
        for (const [ac, sec, other] of [['b737', 2, /A380|747/], ['a380', 3, /737/]]) {
          await pg.evaluate((a) => { setAc(a); setTab('parts'); }, ac); await pg.waitForTimeout(1200);
          const id = await pg.evaluate('Object.keys(PARTS).find((k)=>PARTS[k].parent&&partVisible(k)&&acLocked("part",k))||""');
          if (id) { await pg.evaluate((k) => select(k), id); await pg.waitForTimeout(800); }
          const L = await pg.evaluate('(()=>{const l=document.querySelector("#cSum .acLock"); return l?{t:l.textContent.replace(/\\s+/g," "), code:!!l.querySelector("[data-accode]")}:null})()');
          ok(!!id && !!L && L.code && /يحتاج كود|تحتاج كود/.test(L.t) && !PAY.test(L.t) && !other.test(L.t), `sections: on the ${ac} the sub-part lock (${id}) of a student without a code names section ${sec} only, with «عندي كود» ${JSON.stringify(L)}`);
        }
        await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(600); await pg.evaluate('lrnOpen(Object.keys(LESSONS)[0],3)'); await pg.waitForTimeout(1200);
        const LL = await pg.evaluate('(()=>{const l=document.querySelector("#lArt .acLock"); return l?l.textContent.replace(/\\s+/g," "):""})()');
        ok(/سيسنا 172/.test(LL) && /737/.test(LL) && /A380/.test(LL) && !PAY.test(LL), `sections: a library lesson's lock names every section, any of which opens it «${LL.slice(0, 120)}»`);
        // a Cessna lesson (186l): none is free (config/access.json); all are section 1, whose lock names that section alone, with «عندي كود»
        const C7 = await pg.evaluate('({free:["c7e","c7p"].reduce((a,b)=>a+LESSONS[b].filter((l,i)=>!acLocked("lesson",b,i)).length,0), f0:acLocked("lesson","c7e",0), l1:acLocked("lesson","c7e",1), h:(()=>{const d=document.createElement("div"); d.innerHTML=acLockHTML("lesson",AC_SEC.c172); const l=d.querySelector(".acLock"); return {t:l.textContent.replace(/\\s+/g," "), code:!!l.querySelector("[data-accode]")}; })()})');
        ok(C7.free === 0 && C7.f0 && C7.l1 && C7.h.code && !PAY.test(C7.h.t) && !/737|A380/.test(C7.h.t), `sections: without a code no Cessna lesson is open, the first of a module neither; the lock names section 1 alone ${JSON.stringify(C7)}`);
      } catch (e) { fails.push(`sections: ${String(e).slice(0, 240)}`); }
      errs.forEach((e) => fails.push(`sections: ${e}`)); await ctx.close(); }
    // the Cessna 172 part card in the app (186j c7Card, A7): the name and function are free; the detailed card is section 1 and comes from
    // /api/part/1/<id>, only for an id this deploy lists in its visibility meta (tools/pages/c7_site.mjs). The production build lists none,
    // so the meta is injected here (route() on the page, AMENDMENTS B6): propeller and spinner are "published", the wing is not.
    { const PCARD = JSON.parse(fs.readFileSync(ROOT + '/content/c172/parts/propeller.json', 'utf8')), FACTS = {};
      for (const f of [ROOT + '/content/facts/c172s.json', ...fs.readdirSync(ROOT + '/content/facts.d').filter((x) => x.endsWith('.json')).map((x) => ROOT + '/content/facts.d/' + x)])
        for (const x of JSON.parse(fs.readFileSync(f, 'utf8'))) if (!FACTS[x.key]) FACTS[x.key] = { value: x.value, unit: x.unit, status: x.status, source_id: x.source_id };
      const PAGE = fs.readFileSync(SITE + '/index.html', 'utf8'), META = '<meta name="birjis-c7p" content="">';
      ok(PAGE.includes(META) && PAGE.includes('<meta name="birjis-c7l" content="">'), 'c7 card: the production page lists no Cessna lesson or part card in its visibility metas (drafts hidden)');
      const INJ = PAGE.replace(META, '<meta name="birjis-c7p" content="propeller,spinner">');
      const PER = [['anonymous', null, 200], ['free user', {}, 200], ['section 1', { 1: { live: true, expires_at: '2027-12-01T00:00:00Z' } }, 200], ['owner', 'owner', 404], ['section 1, network down', { 1: { live: true, expires_at: '2027-12-01T00:00:00Z' } }, 0]];
      for (const [who, ent, ans] of PER) {
        const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(), errs = [], asked = [];
        pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });   // the 404 / failed request itself is expected here
        await pg.route((u) => u.pathname === '/', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: INJ }));
        await pg.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
        const user = ent === null ? null : ent === 'owner' ? { ...ME.user, admin: true, owner: true, ent: {} } : { ...ME.user, ent };
        await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user, config: {} }) }));
        let down = ans === 0;
        await pg.route('**/api/part/**', (r) => { asked.push(r.request().url().replace(/^[a-z]+:\/\/[^/]+/, '')); if (down) return r.abort('failed');
          if (ans !== 404 && r.request().url().endsWith('/api/part/1/propeller')) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'private, no-store' }, body: JSON.stringify({ part: PCARD, facts: FACTS }) });
          r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }); });
        const T = `c7 card ${who}`;
        try {
          await pg.goto(URL); await pg.waitForFunction('typeof c7State==="function"&&typeof S!=="undefined"&&ACCT.loaded', null, { timeout: 30000 }); await pg.waitForTimeout(800);
          if (ent === null) ok(await pg.evaluate('!!document.getElementById("acGate")&&!document.getElementById("acGate").hidden'), `${T}: the sign-in screen comes first`);
          await pg.evaluate('setTab("parts"); setAc("c172")'); await pg.waitForTimeout(1500);
          const card = (id) => pg.evaluate((k) => { select(k); return new Promise((o) => setTimeout(() => { const d = document.getElementById('c7Det'), l = d.querySelector('.acLock'); o({ open: !document.getElementById('card').hidden, sum: document.getElementById('cSum').textContent, shown: !d.hidden, text: d.innerText.replace(/\s+/g, ' '),
            lock: l ? { t: l.textContent.replace(/\s+/g, ' '), code: !!l.querySelector('[data-accode]') } : null, retry: !!d.querySelector('[data-c7retry]'), ins: d.querySelectorAll('ul li').length, rel: d.querySelectorAll('[data-uirel^="c7_"]').length, les: [...d.querySelectorAll('a[data-c7lesson]')].map((a) => a.getAttribute('href')),
            grp: (document.querySelector('#uiCardMeta .c7grp') || {}).textContent || '', st: c7State('part', k) }); }, 900)); }, id);
          const c = await card('c7_propeller'), fn = PCARD.function_ar;
          ok(c.open && c.shown && c.sum === fn && /K/.test(c.grp) && c.st === 'fetch', `${T}: the propeller card has its free part (name, function, group ${JSON.stringify(c.grp)}) and the detail block`);
          if (ent === null || (ent && typeof ent === 'object' && !ent[1])) ok(!!c.lock && c.lock.code && !PAY.test(c.lock.t) && /سيسنا 172/.test(c.lock.t) && !/737|A380/.test(c.lock.t) && !asked.length, `${T}: locked, section 1 named, with «عندي كود», nothing asked of the server ${JSON.stringify(c.lock)} ${asked.join(' ')}`);
          if (ans === 200 && ent && ent[1]) ok(!c.lock && c.text.includes(PCARD.location_ar.slice(0, 30)) && c.text.includes('الوصف') && c.ins === PCARD.inspection_ar.length + PCARD.pilot_notes_ar.length + (PCARD.needs_review || []).length && c.rel === PCARD.related.length && c.les.length === PCARD.lessons.length && c.les.every((h) => /^\/c172\/lessons\/(engineer|pilot)\/[ep]\d{3}\/$/.test(h)) && asked.join() === '/api/part/1/propeller',
            `${T}: the detailed card comes from /api/part/1/propeller and is shown (${c.ins} list items, ${c.rel} related parts, ${c.les.length} lesson links) ${asked.join(' ')}`);
          if (ans === 404) ok(!c.lock && !c.retry && /قيد المراجعة/.test(c.text) && asked.join() === '/api/part/1/propeller', `${T}: a 404 says «قيد المراجعة», no retry ${JSON.stringify(c.text.slice(0, 80))}`);
          // C6: the card's lesson link opens that lesson in the Lessons tab, in its own state: this deploy publishes no Cessna lesson
          // (its birjis-c7l meta is empty), so «الدرس قيد المراجعة», and nothing is asked of the server
          if (ans === 200 && ent && ent[1]) {
            const want = PCARD.lessons[0]; await pg.evaluate('uiCardToggle(true)'); await pg.waitForTimeout(300);   // the phone's card shows its details once opened in full
            await pg.click(`#c7Det a[data-c7lesson="${want}"]`); await pg.waitForFunction('S.tab==="learn"&&!!document.querySelector("#lArt .lhd")', null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(400);
            const o = await pg.evaluate((id) => { const at = C7L.at[id] || [], a = document.getElementById('lArt'); return { tab: S.tab, at: LRN.book + ':' + LRN.i, want: at.join(':'), h3: (a.querySelector('.lhd h3') || {}).textContent, title: at.length ? LESSONS[at[0]][at[1]].ar : '', t: a.innerText.replace(/\s+/g, ' ').slice(0, 200), path: location.pathname + location.search + location.hash }; }, want);
            ok(o.tab === 'learn' && o.at === o.want && o.h3 === o.title && /الدرس قيد المراجعة/.test(o.t) && o.path === '/' && asked.join() === '/api/part/1/propeller', `${T}: the card's lesson link ${want} opens that lesson in the Lessons tab, «قيد المراجعة» here, nothing asked ${JSON.stringify(o)} ${asked.join(' ')}`);
          }
          if (ans === 0) { ok(c.retry && /تعذّر/.test(c.text), `${T}: a failed request offers «أعد المحاولة» ${JSON.stringify(c.text.slice(0, 80))}`);
            down = false; await pg.evaluate('document.querySelector("#c7Det [data-c7retry]").click()'); await pg.waitForTimeout(900); ok(await pg.evaluate('document.getElementById("c7Det").innerText.includes("الوصف")'), `${T}: «أعد المحاولة» loads the card`); }
          // an id this deploy does not publish is never asked for: «قيد المراجعة» for everyone, the owner included
          const n0 = asked.length, w = await card('c7_wing');
          ok(w.st === 'review' && /قيد المراجعة/.test(w.text) && !w.lock && asked.length === n0, `${T}: the wing (not in the meta) is «قيد المراجعة» and never fetched ${JSON.stringify(w.text.slice(0, 60))}`);
          const a = await pg.evaluate('(setAc("a380"), select("engine"), new Promise((o)=>setTimeout(()=>o({det:document.getElementById("c7Det").hidden, ins:!document.getElementById("cIns").closest("details").hidden}),600)))');
          ok(a.det && a.ins, `${T}: an airliner part has no Cessna block and keeps its inspection list ${JSON.stringify(a)}`);
        } catch (e) { fails.push(`${T}: ${String(e).slice(0, 240)}`); }
        errs.forEach((e) => fails.push(`${T}: ${e}`)); if (SHOTS) await pg.screenshot({ path: `${SHOTS}/mobile-10-c7card-${who.replace(/\W+/g, '-')}.png` }); await ctx.close();
      }
      // the Cessna cockpit in the app's Cockpit tab (186k, B5): the /c172/cockpit/ cockpit in a shadow root; explore is free, the quiz,
      // checklist, simulation and failures are section 1 (the lock in the light DOM, slotted in); the texts of check / sim / fail come
      // from /api/cockpit/1 only for section 1 or the owner; leaving the tab removes it and stops its loop. Same page as above (the
      // visibility meta injected), every other /api/ answer a 404.
      // the served modes carry their English (*_en: tools/pages/paid.mjs cockpitModesPayload). Synthetic here (tests/lib/c7fixture.cjs: the
      // file's own English set aside by enStrip, every text given a marked one by enFill), so the checks below find the served English
      // whatever the file holds, before and after its translation
      const C7F = require('./lib/c7fixture.cjs'), CKM = JSON.parse(fs.readFileSync(ROOT + '/content/c172/cockpit-modes.json', 'utf8')), CKE = C7F.enFill(C7F.enStrip(CKM));
      const CKBODY = JSON.stringify({ modes: { checklist: CKE.checklist, sim_intro_ar: CKE.sim_intro_ar, sim_intro_en: CKE.sim_intro_en, sim_realign_ar: CKE.sim_realign_ar, sim_realign_en: CKE.sim_realign_en,
        fail_intro_ar: CKE.fail_intro_ar, fail_intro_en: CKE.fail_intro_en, failures: CKE.failures, facts_used: CKM.facts_used || [] }, facts: FACTS });
      for (const [who, ent] of [['anonymous', null], ['free user', {}], ['section 1', { 1: { live: true, expires_at: '2027-12-01T00:00:00Z' } }], ['owner', 'owner']]) {
        const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(), errs = [], asked = [];
        pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
        await pg.route((u) => u.pathname === '/', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: INJ }));
        await pg.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
        const user = ent === null ? null : ent === 'owner' ? { ...ME.user, admin: true, owner: true, ent: {} } : { ...ME.user, ent }, open = ent === 'owner' || !!(ent && ent[1]);
        await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user, config: {} }) }));
        let bought = false;   // the server's answer follows a payment made during the test
        await pg.route('**/api/cockpit/**', (r) => { asked.push(r.request().url().replace(/^[a-z]+:\/\/[^/]+/, ''));
          r.fulfill(open || bought ? { status: 200, contentType: 'application/json', headers: { 'cache-control': 'private, no-store' }, body: CKBODY } : { status: ent === null ? 401 : 402, contentType: 'application/json', body: '{}' }); });
        const T = `c7 cockpit ${who}`;
        const box = () => pg.evaluate(() => { const h = document.querySelector('#tp .ck7host'), sr = h && h.shadowRoot, m = sr && sr.querySelector('#ckMode'), l = document.getElementById('ck7Lock'), s = sr && sr.querySelector('#ckMode slot[name="lock"]'), a = l && l.querySelector('.acLock');
          return { mode: m ? m.innerText.replace(/\s+/g, ' ') : '', slotted: !!(s && s.assignedElements().includes(l)), lock: a ? { t: a.textContent.replace(/\s+/g, ' '), code: !!a.querySelector('[data-accode]'), h: a.getBoundingClientRect().height } : null }; });
        try {
          await pg.goto(URL + '?flat=1'); await pg.waitForFunction('typeof c7State==="function"&&typeof S!=="undefined"&&ACCT.loaded', null, { timeout: 30000 }); await pg.waitForTimeout(800);
          await pg.evaluate('setAc("c172"); setTab("ckpt")'); await pg.waitForTimeout(1200);
          const c = await pg.evaluate(() => { const h = document.querySelector('#tp .ck7host'), sr = h && h.shadowRoot, w = sr && sr.querySelector('.ck-svgwrap');
            return { host: !!sr, hs: sr ? sr.querySelectorAll('.hs').length : 0, airliner: !!document.querySelector('#tp .ck'), ltr: !!w && w.getAttribute('dir') === 'ltr', app: !!sr && sr.querySelector('.cockpit-app').getAttribute('dir') === 'rtl',
              foot: (document.querySelector('#tp .ck7foot') || {}).textContent || '', m: !!CK7.m, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
          ok(c.host && c.hs >= 60 && !c.airliner && c.ltr && c.app && c.m && c.sideways <= 0, `${T}: the Cockpit tab holds the Cessna cockpit in a shadow root (${c.hs} hotspots, panel ltr, no airliner panel, no sideways scroll ${c.sideways})`);
          // on a phone the zoom buttons are a bar under the panel: at the start zoom and zoomed out to fit, no hotspot drawn on screen is under
          // them (over the panel they took the taps of DISPLAY BACKUP, CLR, ENT and the FMS knob, and of the hour meter once zoomed out)
          if (who === 'anonymous') { const zc = []; for (const z of ['start', 'fit']) { if (z === 'fit') { await pg.evaluate(() => document.querySelector('#tp .ck7host').shadowRoot.querySelector('.ck-zoom [data-z="0"]').click()); await pg.waitForTimeout(300); }
              zc.push(await pg.evaluate((z) => { const R = document.querySelector('#tp .ck7host').shadowRoot; R.querySelector('.ck-svgwrap').scrollIntoView({ block: 'center' }); const w = R.querySelector('.ck-svgwrap').getBoundingClientRect(), zb = R.querySelector('.ck-zoom').getBoundingClientRect(), cov = []; let n = 0;
                R.querySelectorAll('g.hs[data-id]').forEach((g) => { const b = g.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; if (!b.width || x < w.left || x > w.right || y < w.top || y > w.bottom) return; n++; const h = R.elementFromPoint(x, y); if (h && h.closest && h.closest('.ck-zoom')) cov.push(g.dataset.id); });
                return { z, n, cov, apart: zb.top >= w.bottom - 0.5 || zb.bottom <= w.top }; }, z)); }
            ok(zc.every((x) => x.n >= 20 && !x.cov.length && x.apart), `${T}: 390 px: the zoom buttons sit apart from the panel and cover no hotspot on screen ${JSON.stringify(zc)}`);
            await pg.evaluate(() => { CK7.m.setState({ vb: [0, 60, 860, 483.75] }); }); }
          ok(/Garmin وG1000 علامتان تجاريتان/.test(c.foot), `${T}: the trademark line is under the cockpit`);
          // explore: free for everybody, a tap opens the hotspot's card
          const ex = await pg.evaluate(() => { const sr = document.querySelector('#tp .ck7host').shadowRoot, k = sr.querySelector('.hs[data-id="fuel_selector"]') || sr.querySelector('.hs[data-id]'); k.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            const card = sr.querySelector('#ckCard'); return { id: k.dataset.id, open: !card.hidden, sel: k.classList.contains('sel'), name: (card.querySelector('h3') || {}).textContent || '' }; });
          ok(ex.open && ex.sel && ex.name.length > 2 && !(await box()).lock, `${T}: explore is free: a tap opens the card of ${ex.id} «${ex.name}»`);
          for (const m of ['quiz', 'check']) {
            await pg.evaluate((k) => CK7.m.setMode(k), m); await pg.waitForTimeout(900); const x = await box();
            if (!open) ok(!!x.lock && x.slotted && x.lock.h > 20 && x.lock.code && !PAY.test(x.lock.t) && /سيسنا 172/.test(x.lock.t) && !/737|A380/.test(x.lock.t), `${T}: ${m} is locked, the light-DOM lock box names section 1, with «عندي كود» ${JSON.stringify(x.lock)}`);
            else if (m === 'quiz') ok(!x.lock && /أين:/.test(x.mode), `${T}: the quiz is open «${x.mode.slice(0, 50)}»`);
            else ok(!x.lock && x.mode.includes(CKM.checklist[0].phase_ar) && /الخطوة 1 من/.test(x.mode), `${T}: the checklist shows its steps from /api/cockpit/1 «${x.mode.slice(0, 70)}»`);
            // a tap on the panel under the locked quiz opens that device's card (no quiz runs: it used to throw on QZ null)
            if (!open && m === 'quiz') { const tq = await pg.evaluate(() => { const sr = document.querySelector('#tp .ck7host').shadowRoot, k = sr.querySelector('.hs[data-id="master_switch"]') || sr.querySelectorAll('.hs[data-id]')[3];
                sr.querySelector('#ckCard').hidden = true; k.dispatchEvent(new MouseEvent('click', { bubbles: true })); return { id: k.dataset.id, card: !sr.querySelector('#ckCard').hidden }; }); await pg.waitForTimeout(100);
              ok(tq.card && !errs.length, `${T}: a tap on ${tq.id} under the locked quiz opens its card, no page error ${errs.slice(0, 1).join('')}`); }
          }
          ok(open ? asked.join() === '/api/cockpit/1' : !asked.length, `${T}: /api/cockpit/1 asked ${open ? 'once' : 'never'} (${asked.join(' ') || 'none'})`);
          if (who === 'section 1') {
            // English (embed.js lang "en", 186k): the cockpit is mounted again on the open checklist; its phase and step are the served English,
            // the failure's explanation too, no «Arabic only» line and no second request; a hotspot card shows its English name and description
            // (without its desc_en, its Arabic marked and the line once); back in Arabic, the Arabic steps
            // (cardAr: the device card opened above, kept open across the switch, shows a text without its English: the line is for it)
            const ck = () => pg.evaluate(() => { const r = CK7.m.root, m = r.querySelector('#ckMode'); return { mode: CK7.m.mode, lang: r.getAttribute('lang'), t: m.innerText.replace(/\s+/g, ' '), n: document.querySelectorAll('#ck7Ar').length,
              cardAr: !!r.querySelector('#ckCard:not([hidden]) [lang=ar]'), ar: (m.textContent.match(/\S*[\u0600-\u06FF]\S*/g) || []).slice(0, 5) }; });
            await pg.evaluate('ilSetLang("en",{save:false})'); await pg.waitForTimeout(1200);
            const s0 = CKE.checklist.find((x) => (x.panels || []).includes('nxi')), ce = await ck();
            ok(ce.mode === 'check' && ce.lang === 'en' && ce.t.includes(s0.phase_en) && /step 1 of \d+/.test(ce.t) && /Synthetic English/.test(ce.t.split('step 1 of')[1] || '') && ce.n === (ce.cardAr ? 1 : 0) && !ce.ar.length && asked.join() === '/api/cockpit/1',
              `${T}: in English the open checklist shows the served English step and phase, no «Arabic only» line but for an Arabic card, no second request ${JSON.stringify(ce).slice(0, 260)} ${asked.join(' ')}`);
            await pg.evaluate('CK7.m.setMode("fail")'); await pg.waitForTimeout(300);
            await pg.evaluate(() => CK7.m.root.querySelector('#ckMode [data-f="alt_static"]').click()); await pg.waitForTimeout(200);
            const fe = await ck(); ok(fe.t.includes(CKE.fail_intro_en.replace(/\{\{[^}]+\}\}/g, '').replace(/\s+/g, ' ').trim().split(' ').slice(0, 2).join(' ')) && /Alternate static source/.test(fe.t) && /Synthetic English/.test((await pg.evaluate(() => CK7.m.root.querySelector('#failOut').textContent))) && fe.n === (fe.cardAr ? 1 : 0) && !fe.ar.length,
              `${T}: in English the failures mode, its intro and the failure's explanation are the served English ${JSON.stringify(fe).slice(0, 260)}`);
            // a failure switched on looks pressed (the buttons looked the same on and off), and the simulator readout says what the VSI shows
            // and the actual rate in English words («VSI shows 66 of 0 ft/min» read as a fraction)
            await pg.waitForTimeout(300);
            const fp = await pg.evaluate(() => { const r = CK7.m.root; return { bs: [...r.querySelectorAll('#ckMode [data-f]')].map((b) => [b.dataset.f, b.getAttribute('aria-pressed'), getComputedStyle(b).backgroundColor, getComputedStyle(b).color]), sim: (r.querySelector('#simOut') || {}).textContent || '' }; });
            const on = fp.bs.find((x) => x[1] === 'true'), off = fp.bs.find((x) => x[1] === 'false');
            ok(on && off && on[0] === 'alt_static' && on[2] !== off[2] && on[3] !== off[3], `${T}: a failure switched on looks pressed, another one does not ${JSON.stringify(fp.bs)}`);
            ok(/VSI shows −?-?\d+ ft\/min \(actual −?-?\d+ ft\/min; it lags a little\)/.test(fp.sim) && !/ of /.test(fp.sim), `${T}: the English simulator readout: «VSI shows N ft/min (actual M ft/min; …)» ${JSON.stringify(fp.sim)}`);
            await pg.evaluate('CK7.m.setMode("explore"); CK7.m.highlight("fuel_selector")'); await pg.waitForTimeout(300);
            // (the hotspots are the app's own, content/c172/cockpit.json in 186i: the fuel selector's description has its English or not)
            const FS_EN = !!((JSON.parse(fs.readFileSync(ROOT + '/content/c172/cockpit.json', 'utf8')).hotspots.find((h) => h.id === 'fuel_selector') || {}).desc_en || '').trim();
            const he = await pg.evaluate(() => { const c = CK7.m.root.querySelector('#ckCard'), d = c.querySelector('h3 + p'); return { n: document.querySelectorAll('#ck7Ar').length, h: (c.querySelector('h3') || {}).textContent, ar: !!d && d.getAttribute('lang') === 'ar' && d.getAttribute('dir') === 'rtl',
              en: !!d && !d.hasAttribute('lang') && d.textContent.trim().length > 10 && !/[\u0600-\u06FF]/.test(d.textContent) }; });
            ok(he.h === await pg.evaluate('C7D.hotspots_en.fuel_selector') && (FS_EN ? he.n === 0 && he.en : he.n === 1 && he.ar), `${T}: in English the fuel selector's card: the English name, ${FS_EN ? 'its English description, no «Arabic only» line' : 'without its English the Arabic description marked, the «Arabic only» line once'} ${JSON.stringify(he)}`);
            // a device card in English: its checklist steps are whole sentences one after the other, never joined by commas («…then press ENT.,
            // Set the fuel totalizer…» on the MFD's card)
            const ms = await pg.evaluate(() => { const r = CK7.m.root; r.querySelector('.hs[data-id="mfd"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); return [...r.querySelectorAll('#ckCard p')].map((p) => p.textContent).find((t) => /^In the checklist: /.test(t)) || ''; });
            ok(/^In the checklist: \S.*\. [A-Z]/.test(ms) && !/[.!?],/.test(ms), `${T}: in English the MFD card's checklist steps follow one another as sentences ${JSON.stringify(ms)}`);
            await pg.evaluate('CK7.m.setMode("check")'); await pg.waitForTimeout(300); await pg.evaluate('ilSetLang("ar",{save:false})'); await pg.waitForTimeout(1200);
            const ca = await ck(); ok(ca.mode === 'check' && ca.lang === 'ar' && /الخطوة 1 من/.test(ca.t) && ca.t.includes(s0.phase_ar) && !ca.n, `${T}: back in Arabic the checklist is Arabic again, no note ${JSON.stringify(ca).slice(0, 200)}`);
            // a language change keeps what the cockpit showed (embed.js getState/setState, 186k): the checklist step, the open card, the lit
            // hotspot, the slider, the failure with its explanation and the zoom, both ways, with no second request (it used to come back on
            // step 1 with the card closed)
            const sv = () => pg.evaluate(() => { const r = CK7.m.root, c = r.querySelector('#ckCard'), f = r.querySelector('#ckMode [data-f="alt_static"]');
              return { lang: r.getAttribute('lang'), mode: CK7.m.mode, t: r.querySelector('#ckMode').innerText.replace(/\s+/g, ' '), card: c.hidden ? '' : (c.querySelector('h3') || {}).textContent, sel: [...r.querySelectorAll('.hs.sel')].map((x) => x.dataset.id).join(),
                hl: [...r.querySelectorAll('.hs.hl')].map((x) => x.dataset.id).join(), ias: CK7.m.S.ias, fail: CK7.m.S.alt_static, pressed: f ? f.getAttribute('aria-pressed') : '', out: (r.querySelector('#failOut') || {}).textContent || '',
                vb: r.querySelector('.ck-svg').getAttribute('viewBox'), en: C7D.hotspots_en.master_switch }; });
            const MS_AR = JSON.parse(fs.readFileSync(ROOT + '/content/c172/cockpit.json', 'utf8')).hotspots.find((h) => h.id === 'master_switch').name_ar, EFF_AR = CKE.failures.alt_static.effect_ar.split('{{')[0].trim().slice(0, 24);
            await pg.evaluate(() => { const r = CK7.m.root; CK7.m.setMode('sim'); const s = r.querySelector('#ckMode input[data-k="ias"]'); s.value = '123'; s.dispatchEvent(new Event('input', { bubbles: true }));
              CK7.m.setMode('fail'); if (!CK7.m.S.alt_static) r.querySelector('#ckMode [data-f="alt_static"]').click(); r.querySelector('.ck-zoom [data-z="in"]').click();
              CK7.m.setMode('check'); r.querySelector('#ckNext').click(); r.querySelector('#ckNext').click(); CK7.m.highlight('fuel_selector'); r.querySelector('.hs[data-id="master_switch"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); });
            await pg.waitForTimeout(200); const s1 = await sv();
            await pg.evaluate('ilSetLang("en",{save:false})'); await pg.waitForTimeout(1200); const s2 = await sv();
            ok(/الخطوة 3 من/.test(s1.t) && s2.lang === 'en' && s2.mode === 'check' && /step 3 of \d+/.test(s2.t) && s2.card === s2.en && s2.sel === 'master_switch' && s2.hl === 'fuel_selector' && s2.ias === 123 && s2.fail === true && s2.vb === s1.vb && Number(s1.vb.split(' ')[2]) < 860 && asked.join() === '/api/cockpit/1',
              `${T}: switched to English the cockpit keeps the checklist step, the open card, the lit hotspot, the slider, the failure and the zoom ${JSON.stringify([s1, s2]).slice(0, 400)} ${asked.join(' ')}`);
            await pg.evaluate('CK7.m.setMode("fail")'); await pg.waitForTimeout(300); const s3 = await sv();
            await pg.evaluate('ilSetLang("ar",{save:false})'); await pg.waitForTimeout(1200); const s4 = await sv();
            ok(s3.pressed === 'true' && /Synthetic English/.test(s3.out) && s4.lang === 'ar' && s4.mode === 'fail' && s4.pressed === 'true' && EFF_AR.length > 10 && s4.out.includes(EFF_AR) && s4.card === MS_AR && s4.hl === 'fuel_selector' && s4.ias === 123 && s4.vb === s1.vb && asked.join() === '/api/cockpit/1',
              `${T}: back in Arabic the failures mode keeps the failure on with its explanation, the card, the lit hotspot, the slider and the zoom ${JSON.stringify([s3, s4]).slice(0, 400)}`);
            await pg.evaluate(() => { CK7.m.root.querySelector('#ckMode [data-f="alt_static"]').click(); });
            // the quiz too: the same questions, the one on screen and the score, both ways
            await pg.evaluate('CK7.m.setMode("quiz")'); await pg.waitForTimeout(300); const q0 = await pg.evaluate(() => CK7.m.getState().quiz);
            await pg.evaluate((id) => CK7.m.root.querySelector(`.hs[data-id="${id}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), q0.ids[0]); await pg.waitForTimeout(1000);
            const qz = () => pg.evaluate(() => ({ q: CK7.m.getState().quiz, lang: CK7.m.root.getAttribute('lang'), t: CK7.m.root.querySelector('#ckMode').innerText.replace(/\s+/g, ' ') }));
            await pg.evaluate('ilSetLang("en",{save:false})'); await pg.waitForTimeout(1200); const q1 = await qz(), qn = await pg.evaluate((id) => C7D.hotspots_en[id], q0.ids[1]);
            await pg.evaluate('ilSetLang("ar",{save:false})'); await pg.waitForTimeout(1200); const q2 = await qz();
            ok(q0.ids.length > 2 && q1.lang === 'en' && q1.q && q1.q.ids.join() === q0.ids.join() && q1.q.i === 1 && q1.q.score === 1 && new RegExp(`Question 2 of ${q0.ids.length} · points 1`).test(q1.t) && q1.t.includes(`Where is the ${qn}?`)
              && q2.lang === 'ar' && q2.q && q2.q.ids.join() === q0.ids.join() && q2.q.i === 1 && new RegExp(`السؤال 2 من ${q0.ids.length} · النقاط 1`).test(q2.t) && asked.join() === '/api/cockpit/1',
              `${T}: the quiz keeps its questions, the second one on screen and the score of 1 into English and back ${JSON.stringify([q0, q1.t.slice(0, 80), q2.t.slice(0, 80)])}`);
          }
          if (ent && !open) {   // a payment while the tab is open: the "acct" event opens the mode and asks for the texts
            bought = true; await pg.evaluate('ACCT.user={...ACCT.user,ent:{1:{live:true,expires_at:"2027-12-01T00:00:00Z"}}}; acRefresh()'); await pg.waitForTimeout(600);
            const y = await box(); ok(!y.slotted && /الخطوة 1 من/.test(y.mode) && asked.join() === '/api/cockpit/1', `${T}: after section 1 is bought the open checklist is drawn with its steps «${y.mode.slice(0, 50)}» ${asked.join(' ')}`);
          }
          // leaving the tab: the host is gone, CK7.m is cleared and the handle's loop no longer runs
          await pg.evaluate('CK7.m.setMode("explore"); window.__ck7=CK7.m'); await pg.waitForTimeout(400);
          const t0 = await pg.evaluate('__ck7.S.t'); await pg.evaluate('setTab("parts")'); await pg.waitForTimeout(300);
          const t1 = await pg.evaluate('__ck7.S.t'); await pg.waitForTimeout(600);
          const g = await pg.evaluate('({host:!!document.querySelector(".ck7host"), m:CK7.m, t:__ck7.S.t})');
          ok(t0 > 0 && !g.host && g.m === null && g.t === t1, `${T}: after setTab("parts") the cockpit is removed and its loop stopped ${JSON.stringify({ t0, t1, ...g })}`);
        } catch (e) { fails.push(`${T}: ${String(e).slice(0, 240)}`); }
        errs.forEach((e) => fails.push(`${T}: ${e}`)); await ctx.close();
      }
      // the Cessna lessons on the website (186l c7lGet, C4): a lesson this deploy publishes (its id in the birjis-c7l meta, injected here:
      // E001 free, E002 not) comes from /api/lesson/1/<id> with its facts, glossary terms and sources; E003 is not in the meta, so it is
      // «الدرس قيد المراجعة» and never asked for. 200 → the article; 402 → the account is reloaded once, then the section-1 lock;
      // 404 → «قيد المراجعة» (never «أعد المحاولة»); 401 → sign in; no answer → «أعد المحاولة». The answers mimic content.mjs. The lesson's lab
      // (its canvas) shows only with the text, after a 200.
      { const LF = require('./lib/c7fixture.cjs')(['E001', 'E002']), FREE = { E001: true, E002: false }, S1 = { 1: { live: true, expires_at: '2027-12-01T00:00:00Z' } };
        // E002 as the section-1 subscriber gets it: with its English (*_en, synthetic where the file has none yet: tests/lib/c7fixture.cjs)
        const LFE = { E002: require('./lib/c7fixture.cjs').enFill(LF.lessons.E002) };
        const ans = (id, en) => { const L = (en && LFE[id]) || LF.lessons[id], used = new Set([...JSON.stringify(L).matchAll(/\{\{fact:([^}]+)\}\}/g)].map((m) => m[1]));
          return { lesson: { ...L, free: FREE[id] }, facts: Object.fromEntries([...used].filter((k) => LF.facts[k]).map((k) => [k, LF.facts[k]])), glossary: Object.fromEntries((L.key_terms || []).filter((t) => LF.glossary[t]).map((t) => [t, LF.glossary[t]])),
            sources: Object.fromEntries((L.sources || []).filter((x) => LF.sources[x.id]).map((x) => [x.id, LF.sources[x.id]])), draft: L.status === 'draft' }; };
        const INJL = PAGE.replace('<meta name="birjis-c7l" content="">', '<meta name="birjis-c7l" content="E001,E002">');
        // [who, the signed-in user, the server's answer per id: a status, 'ok' (200 with the lesson) or 'down' (no answer)]
        const PERS = [['free user', { ...ME.user, ent: {} }, { E001: 'ok', E002: 402 }], ['section 1', { ...ME.user, ent: S1 }, { E001: 'ok', E002: 'ok' }],
          ['owner, drafts not served', { ...ME.user, admin: true, owner: true, ent: {} }, { E001: 404, E002: 404 }], ['section 1, network down', { ...ME.user, ent: S1 }, { E002: 'down' }],
          ['access closed on the server', { ...ME.user, active: true, paidUntil: Date.now() + 30 * 864e5, ent: {} }, { E002: 402 }], ['section 1, signed out on the server', { ...ME.user, ent: S1 }, { E002: 401 }]];
        const read = (i) => { const a = document.getElementById('lArt'), l = a.querySelector('.acLock'), L = LESSONS.c7e[i], F = C7D.facts, fx = { ver: 0, held: 0, bad: [] };
          a.querySelectorAll('.fact[data-k]').forEach((e) => { const f = F[e.dataset.k], t = e.textContent.trim(); if (f && f.status === 'verified') { fx.ver++; if (t !== C7R.factText(f)) fx.bad.push(e.dataset.k + '=' + t); } else { fx.held++; if (t !== 'قيد التحقق') fx.bad.push(e.dataset.k + '=' + t); } });
          const pill = document.querySelector(`#lIdx [data-li="${i}"]`);
          return { at: LRN.book + ':' + LRN.i, h3: (a.querySelector('.lhd h3') || {}).textContent, want: L.ar, st: c7State('lesson', L.id), t: a.innerText.replace(/\s+/g, ' '), body: ((a.querySelector('.c7l .lbody') || {}).innerText || '').length,
            q: a.querySelectorAll('.lquiz .lq').length, nq: L.quiz.length, badge: !!a.querySelector('.c7draft'), terms: a.querySelectorAll('.c7l .terms dt').length, src: a.querySelectorAll('.c7lsrc .sources li').length, fx,
            lock: l ? { t: l.textContent.replace(/\s+/g, ' '), code: !!l.querySelector('[data-accode]') } : null, buy: !!a.querySelector("[data-accode]"), retry: !!a.querySelector('[data-c7lretry]'),
            signin: !!a.querySelector('.c7lst [data-c7signin]'), pill: pill ? { lock: pill.dataset.lock === '1', rv: pill.dataset.rv === '1' } : null, rev: !!a.querySelector('.c7l .review'),
            cv: !!a.querySelector('#lCv'), lcv: !!LRN.cv && LRN.cv === a.querySelector('#lCv') }; };   // the lesson's lab (186k1-186k5): only with its text
        for (const [who, user, A] of PERS) {
          const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(), errs = [], asked = []; let me = 0;
          pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });   // the 401/402/404 or failed request itself is expected here
          await pg.route((u) => u.pathname === '/', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: INJL }));
          await pg.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
          await pg.route('**/api/auth/me', (r) => { me++; r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user, config: {} }) }); });
          await pg.route('**/api/lesson/**', (r) => { const id = r.request().url().split('/').pop(); asked.push(id); const a = A[id] ?? 404;
            if (a === 'down') return r.abort('failed');
            if (a === 'ok') return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'cache-control': 'private, no-store' }, body: JSON.stringify(ans(id, who === 'section 1')) });
            r.fulfill({ status: a, contentType: 'application/json', body: a === 404 ? '{"error":"not_found"}' : a === 402 ? '{"error":"subscribers_only","section":1}' : '{"error":"signin"}' }); });
          // settled: no request on the way and no loading skeleton (the answers are mocked, but the page can be slow under load)
          const settle = async (also = 'true') => { await pg.waitForTimeout(250); await pg.waitForFunction(`!Object.keys(C7L_NET.busy).length&&!document.querySelector("#lArt .c7skel")&&(${also})`, null, { timeout: 10000 }).catch(() => {}); await pg.waitForTimeout(250); };
          const T = `c7 lessons ${who}`, open = async (i, also) => { await pg.evaluate((k) => lrnOpen('c7e', k, false), i); await settle(also); return pg.evaluate(read, i); };
          const body = (x, id) => x.st === 'fetch' && x.h3 === x.want && x.body > 300 && x.q === x.nq && x.nq >= 3 && x.badge && !x.lock && !x.retry && x.terms === Object.keys(ans(id).glossary).length && x.src === Object.keys(ans(id).sources).length && x.src > 0 && x.fx.ver > 0 && !x.fx.bad.length && !x.rev && x.cv && x.lcv;   // (no «قيد التحقق» list of reviewer notes for a student: review copy only; the lab with the text)
          try {
            const HERE = who === 'section 1' ? '/?flat=1' : '/'; await pg.goto(URL + HERE.slice(1)); await pg.waitForFunction('typeof c7lGet==="function"&&typeof S!=="undefined"&&ACCT.loaded', null, { timeout: 30000 }); await pg.waitForTimeout(800);
            await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(600);
            if (who === 'free user') {
              // this deploy publishes E001 and E002: they may be the lesson of the day and are in the plan; no other Cessna lesson is (C7)
              const lod = await pg.evaluate(LOD_PROBE);
              ok(!lod.bad.length && lod.c7.every((id) => id === 'E001' || id === 'E002') && lod.planC7.join() === 'E001,E002' && !lod.planBad.length && lod.dash === 1, `${T}: lesson of the day and the plan offer only the published Cessna lessons (E001, E002), the journey lists the engineer book ${JSON.stringify(lod).slice(0, 300)}`);
              const x = await open(0); ok(!!x.lock && x.lock.code && x.h3 === x.want && x.pill && x.pill.lock && !x.cv && !asked.length, `${T}: E001, the first of its unit, is locked too: nothing is free, nothing asked ${JSON.stringify(x.lock)} ${asked.join(' ')}`);
              const y = await open(1); ok(!!y.lock && y.lock.code && !PAY.test(y.lock.t) && /سيسنا 172/.test(y.lock.t) && !/737|A380/.test(y.lock.t) && y.h3 === y.want && y.pill && y.pill.lock && !y.cv && !y.lcv && !asked.length, `${T}: E002 is locked to section 1, its title shown, no lab, nothing asked of the server ${JSON.stringify(y.lock)} ${asked.join(' ')}`);
              const z = await open(2); ok(z.st === 'review' && /الدرس قيد المراجعة/.test(z.t) && !z.buy && !z.lock && z.pill && z.pill.rv && !z.cv && !z.lcv && !asked.length, `${T}: E003 (not in the meta) is «قيد المراجعة», no code button, no lab, never asked for ${asked.join(' ')}`);
            } else if (who === 'section 1') {
              const x = await open(1); ok(body(x, 'E002') && asked.join() === 'E002', `${T}: E002 comes from /api/lesson/1/E002 and is shown (${x.body} chars) ${asked.join(' ')}`);
              // the paid lesson in English: the API's answer carries its English; English mode shows it (no second request, no «Arabic only»
              // line), then Arabic again
              await pg.evaluate('ilSetLang("en",{save:false})'); await settle('LRN.i===1&&!!document.querySelector("#lArt .c7l[lang=en]")');
              const xe = await pg.evaluate((D) => { const a = document.getElementById('lArt'), c = a.querySelector('.c7l'), L = LESSONS.c7e[1], R = L._R, tx = (e) => (e ? e.textContent : '').replace(/\s+/g, ' ').trim();
                const en = (t) => { const d = document.createElement('div'); d.innerHTML = C7R.inline(t, L._ctx.facts, true); return tx(d); }, held = (t) => [...String(t).matchAll(/\{\{fact:([a-z0-9_.]+)\}\}/g)].some((m) => !R[m[1]] || R[m[1]].status !== 'verified');
                const k = D.quiz.filter((q) => ![q.q_ar, ...q.choices_ar].some(held)), cl = c ? c.cloneNode(true) : null; if (cl) cl.querySelectorAll('.terms [lang=ar]').forEach((e) => e.remove());
                return { lang: c && c.getAttribute('lang'), note: a.querySelectorAll('.c7lar').length, intro: !!c && tx(a.querySelector('.lintro')) === en(D.summary_en), q: !!k.length && tx(a.querySelector('.lquiz .lq p')) === en(k[0].q_en),
                  ar: cl ? (cl.textContent.match(/\S*[\u0600-\u06FF]\S*/g) || []).slice(0, 5) : ['no .c7l'] }; }, LFE.E002);
              ok(xe.lang === 'en' && !xe.note && xe.intro && xe.q && !xe.ar.length && asked.join() === 'E002', `${T}: in English the paid E002 from /api/lesson/1 shows its own English, no «Arabic only» line, no second request ${JSON.stringify(xe)} ${asked.join(' ')}`);
              await pg.evaluate('ilSetLang("ar",{save:false})'); await settle('!document.querySelector("#lArt .c7l[lang]")');
              await open(0); const y = await open(1); ok(body(y, 'E002') && asked.join() === 'E002,E001', `${T}: a lesson already fetched opens again without a second request ${asked.join(' ')}`);
              // C6: the lesson's links act inside the app (186l c7lLinks + the one click listener): E001's «اعرض على الطائرة» (engine and
              // propeller) picks the Cessna, opens Parts and selects the engine; back in the Lessons tab (it reopens E001), its «اعرض في القمرة»
              // opens the Cessna's Cockpit tab with the airspeed tape lit on the NXi panel (the drawn one, ?flat=1; the 3D one: tests/cockpit_shell_test.js). The links keep the site's own pages for a new tab.
              await open(0);
              const L0 = await pg.evaluate(() => [...document.querySelectorAll('#lArt .c7l a.cta')].map((a) => ({ k: a.classList.contains('show3d') ? 's' : 'c', parts: a.dataset.c7parts, mode: a.dataset.c7mode, hl: a.dataset.c7hl, panel: a.dataset.c7panel, href: a.getAttribute('href'), small: (a.querySelector('small') || {}).textContent || '' })));
              const s3 = L0.find((a) => a.k === 's'), ck = L0.find((a) => a.k === 'c'), tape = await pg.evaluate('C7D.hotspots.airspeed_tape');
              ok(!!ck && !!tape && ck.small === tape && !/airspeed_tape/.test(ck.small), `${T}: E001's cockpit link names the instrument it lights («${tape}»), not its id: ${ck && ck.small}`);
              ok(!!s3 && s3.parts === 'engine_io360,propeller' && s3.mode === 'focus' && s3.href === '/c172/?parts=engine_io360,propeller&mode=focus#viewer' && !!ck && ck.hl === 'airspeed_tape' && ck.panel === 'nxi' && ck.href === '/?ac=c172&tab=ckpt&hl=airspeed_tape&panel=nxi',
                `${T}: E001's links name the parts and the hotspot for the app and keep an address for a new tab (the model's page, the app's cockpit) ${JSON.stringify(L0)}`);
              const ac0 = await pg.evaluate('S.ac'); await pg.click('#lArt .c7l a.show3d');
              await pg.waitForFunction('S.ac==="c172"&&S.tab==="parts"&&S.sel==="c7_engine_io360"', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(500);
              const sp = await pg.evaluate(() => ({ ac: S.ac, tab: S.tab, sel: S.sel, card: !document.getElementById('card').hidden, path: location.pathname + location.search + location.hash }));
              ok(ac0 !== 'c172' && sp.ac === 'c172' && sp.tab === 'parts' && sp.sel === 'c7_engine_io360' && sp.card && sp.path === HERE, `${T}: «اعرض على الطائرة» from the ${ac0} picks the Cessna, opens Parts and selects the engine with its card, inside the app ${JSON.stringify(sp)}`);
              await pg.evaluate('setTab("learn")'); await settle('LRN.book==="c7e"&&LRN.i===0&&!!document.querySelector("#lArt .c7l a.cockpit")');
              await pg.click('#lArt .c7l a.cockpit');
              await pg.waitForFunction('S.tab==="ckpt"&&typeof CK7!=="undefined"&&!!CK7.m', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(900);
              const cp = await pg.evaluate(() => { const h = document.querySelector('#tp .ck7host'), sr = h && h.shadowRoot, k = sr && sr.querySelector('.hs[data-id="airspeed_tape"]'), sel = (q) => sr && (sr.querySelector(`[data-p="${q}"]`) || {}).getAttribute?.('aria-selected');
                return { ac: S.ac, tab: S.tab, path: location.pathname + location.search + location.hash, lit: !!(k && k.classList.contains('hl')), first: !!(k && k.classList.contains('sel')), nxi: sel('nxi') }; });
              ok(cp.ac === 'c172' && cp.tab === 'ckpt' && cp.lit && cp.first && cp.nxi === 'true' && cp.path === HERE, `${T}: «اعرض في القمرة» opens the Cessna's Cockpit tab on the NXi panel with the airspeed tape lit and selected, inside the app ${JSON.stringify(cp)}`);
              await pg.evaluate('setTab("learn")'); await settle();
              // C8: one journey with the /c172/ pages (site/v2/common.js birjis-v2-progress, same origin): E002 finished here (every answer
              // right) is there as done with score 100 and today's date; back the other way, a lesson finished on the v2 pages with every
              // answer right (E001, score 100) joins the app's progress at the next load, even with atlas-lrn-done gone, but not one at 60 (P001)
              const x2 = await open(1);
              for (let qi = 0; qi < x2.nq; qi++) { const a = await pg.evaluate((q) => LESSONS.c7e[1].quiz[q].a, qi); await pg.click(`#lArt .lquiz [data-q="${qi}"][data-o="${a}"]`); await pg.waitForTimeout(60); }
              const v2 = await pg.evaluate(() => ({ done: LDONE.has('c7e:1'), p: JSON.parse(localStorage.getItem('birjis-v2-progress') || 'null') })), e2 = v2.p && v2.p.lessons && v2.p.lessons.E002;
              ok(v2.done && !!e2 && e2.done === true && e2.score === 100 && e2.at > 0 && v2.p.days.includes(new Date().toISOString().slice(0, 10)) && Array.isArray(v2.p.parts) && Array.isArray(v2.p.badges) && Object.keys(v2.p.lessons).join() === 'E002',
                `${T}: E002 finished in the app (all ${x2.nq} answers right) is done in the website's v2 progress too ${JSON.stringify(v2.p)}`);
              await pg.evaluate(() => { const p = JSON.parse(localStorage.getItem('birjis-v2-progress')); p.lessons.E001 = { done: true, score: 100, at: Date.now() }; p.lessons.P001 = { done: true, score: 60, at: Date.now() };
                localStorage.setItem('birjis-v2-progress', JSON.stringify(p)); localStorage.removeItem('atlas-lrn-done'); });
              await pg.reload(); await pg.waitForFunction('typeof c7lGet==="function"&&typeof S!=="undefined"&&ACCT.loaded', null, { timeout: 30000 }); await pg.waitForTimeout(800);
              await pg.evaluate('setTab("learn")'); await settle(); await pg.evaluate('lrnOpen("c7e",0,false)'); await settle();
              const back = await pg.evaluate(() => ({ e1: LDONE.has('c7e:0'), e2: LDONE.has('c7e:1'), p1: LDONE.has('c7p:0'), pill: [0, 1].map((i) => /dn/.test((document.querySelector(`#lIdx [data-li="${i}"]`) || {}).className || '')) }));
              ok(back.e1 && back.e2 && !back.p1 && back.pill.every(Boolean), `${T}: after a reload the v2 progress comes back into the app: E001 and E002 done (✓ in the index), P001 at 60% not ${JSON.stringify(back)}`);
            } else if (who === 'owner, drafts not served') {
              const x = await open(0); ok(/الدرس قيد المراجعة/.test(x.t) && !x.retry && !x.buy && !x.lock && !x.cv && x.h3 === x.want && asked.join() === 'E001', `${T}: a 404 shows «الدرس قيد المراجعة», never «أعد المحاولة» or a buy button, no lab ${JSON.stringify(x.t.slice(0, 90))}`);
              await open(1); const y = await open(0); ok(/الدرس قيد المراجعة/.test(y.t) && asked.join() === 'E001,E002', `${T}: the 404 is kept for the session (no second request) ${asked.join(' ')}`);
            } else if (who === 'section 1, network down') {
              const x = await open(1); ok(x.retry && /تعذّر تحميل الدرس/.test(x.t) && !x.lock && !x.cv && asked.join() === 'E002', `${T}: no answer offers «أعد المحاولة», no lab ${JSON.stringify(x.t.slice(0, 90))}`);
              A.E002 = 'ok'; await pg.evaluate('document.querySelector("#lArt [data-c7lretry]").click()'); await settle();
              const y = await pg.evaluate(read, 1); ok(body(y, 'E002') && asked.join() === 'E002,E002', `${T}: «أعد المحاولة» asks again and shows the lesson ${asked.join(' ')}`);
            } else if (who === 'access closed on the server') {
              const m0 = me, x = await open(1, 'C7L_NET.res.E002');   // the first 402 is not kept: the second, after the account reload, is
              ok(!!x.lock && x.lock.code && !PAY.test(x.lock.t) && /سيسنا 172/.test(x.lock.t) && !x.cv && me === m0 + 1 && asked.join() === 'E002,E002', `${T}: the server's 402 reloads the account once, asks once more, then shows the section-1 lock, no lab ${JSON.stringify({ me: me - m0, lock: x.lock })} ${asked.join(' ')}`);
              const y = await open(1); ok(!!y.lock && asked.join() === 'E002,E002' && me === m0 + 1, `${T}: the second 402 is kept: no third request, no new account reload ${asked.join(' ')}`);
            } else {
              const x = await open(1); ok(x.signin && /سجّل دخولك لقراءة هذا الدرس/.test(x.t) && !x.buy && !x.retry && !x.cv && asked.join() === 'E002', `${T}: a 401 asks to sign in, no lab ${JSON.stringify(x.t.slice(0, 90))}`);
              // its button opens the sign-in form itself (the server has no session: the page forgets the account it still held), not the account panel
              await pg.click('#lArt .c7lst [data-c7signin]'); await pg.waitForTimeout(500);
              const si = await pg.evaluate(() => { const d = document.getElementById('acDlg'), g = document.getElementById('acGate'); return { user: !!ACCT.user, dlg: !!(d && d.open && d.querySelector('form[data-acf="login"] input[name="email"]')), gate: !!(g && !g.hidden && g.querySelector('input[name="email"]')), t: d && d.open ? d.textContent.replace(/\s+/g, ' ').slice(0, 80) : '' }; });
              ok(!si.user && (si.dlg || si.gate) && !/غير مشترك|بالشهر/.test(si.t), `${T}: «تسجيل الدخول» after a 401 opens the sign-in form, not the account panel ${JSON.stringify(si)}`);
              await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
            }
            ok(asked.every((id) => id === 'E001' || id === 'E002'), `${T}: only ids in the birjis-c7l meta were asked for ${asked.join(' ')}`);
          } catch (e) { fails.push(`${T}: ${String(e).slice(0, 240)}`); }
          errs.forEach((e) => fails.push(`${T}: ${e}`)); if (SHOTS) await pg.screenshot({ path: `${SHOTS}/mobile-11-c7lesson-${who.replace(/\W+/g, '-')}.png` }); await ctx.close();
        } }
    }
    // the account window of the owner: the link to the codes panel (/admin/), find and a temporary password; no month, plan or payment button
    { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
      await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { ...ME.user, admin: true, ent: {} }, config: { codes: true } }) }));
      await pg.goto(URL); await pg.waitForFunction('typeof acOpen==="function"&&ACCT.loaded', null, { timeout: 30000 }); await pg.waitForTimeout(800);
      await pg.evaluate('acOpen()'); await pg.waitForSelector('#acDlg[open] .acAdmin');
      const ad = await pg.evaluate('({panel:(document.querySelector("#acDlg .acAdmin a")||{getAttribute(){}}).getAttribute("href"), months:document.querySelectorAll("#acDlg .acAdmin button[name=do][value=\'1\'],#acDlg [data-acpay],#acDlg [data-acplans]").length, find:!!document.querySelector("#acDlg .acAdmin button[value=find]"), reset:!!document.querySelector("#acDlg .acAdmin button[value=reset]"), t:document.querySelector("#acDlg").innerText})');
      ok(ad.panel === '/admin/' && !ad.months && ad.find && ad.reset && !PAY.test(ad.t), 'the owner\'s account window: the codes panel, find, temporary password; nothing about paying ' + JSON.stringify({ ...ad, t: ad.t.slice(0, 60) }));
      errs.forEach((e) => fails.push(`owner window: ${e}`)); await ctx.close();
    }
  }
  // the section cards on Home follow the account: /api/auth/me answers after Home is drawn, so a student with section 1
  // must see «مفتوح» and no «عندي كود» right after load (no tab round-trip), the owner on every card, and after sign-out «عندي كود» again
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
    await pg.route('**/api/auth/me', async (r) => { await new Promise((o) => setTimeout(o, 700)); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { ...ME.user, ent: { 1: { live: true, expires_at: '2027-12-01T00:00:00Z' } } }, config: {} }) }); });
    const cards = () => pg.evaluate(() => { const c = [...document.querySelectorAll('.secv2c')]; return { strips: document.querySelectorAll('.secv2').length, tab: S.tab,
      live: c.map((x) => (x.querySelector('.secv2ok') || {}).textContent || ''), code: c.map((x) => !!x.querySelector('[data-accode]')), pay: c.map((x) => x.innerText).join(' ') }; });
    try {
      await pg.goto(URL); await pg.waitForFunction('typeof ACCT!=="undefined"&&ACCT.loaded&&!!document.querySelector(".secv2c")', null, { timeout: 30000 }); await pg.waitForTimeout(400);
      let s = await cards();
      ok(s.tab === 'home' && s.strips === 1 && /مفتوح حتى 01\/12\/2027/.test(s.live[0]) && !s.code[0] && !s.live[1] && s.code[1] && s.code[2] && !PAY.test(s.pay), 'section cards: a student with section 1 sees «مفتوح حتى» and no «عندي كود» on card 1 right after load, and no price on any ' + JSON.stringify(s));
      await pg.evaluate('ACCT.user={...ACCT.user,admin:true,owner:true}; acRefresh()'); s = await cards();
      ok(s.strips === 1 && s.live.every((t) => /مفتوح على حسابك/.test(t)) && !s.code.some(Boolean), 'section cards: the owner sees every card open ' + JSON.stringify(s));
      await pg.evaluate('ACCT.user=null; acRefresh()'); s = await cards();
      ok(s.strips === 1 && s.live.every((t) => !t) && s.code.every(Boolean), 'section cards: after sign-out every card offers «عندي كود» again ' + JSON.stringify(s));
    } catch (e) { fails.push(`section cards: ${String(e).slice(0, 240)}`); }
    errs.forEach((e) => fails.push(`section cards: ${e}`)); await ctx.close(); }
  // the notebook's downloads (143 nbDlSave): on the website (no window.claude) the PNG dialog's «تنزيل» and an attachment's «تنزيل» are
  // plain download links, as before; in a Claude copy granted the downloads capability (window.claude.use("downloads"), mocked here)
  // the same clicks save through it with the file's own Blob and the browser downloads nothing; a refusal other than «declined» says so
  for (const claude of [false, true]) { const T = claude ? 'notebook in a Claude copy' : 'notebook on the website';
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push('page error: ' + String(e).slice(0, 200)));
    try {
      await pg.route('**/api/auth/me', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ME) }));
      if (claude) await pg.addInitScript(() => { window.__saves = []; window.__dlMode = 'ok';
        const dl = Object.freeze({ save: (q) => { window.__saves.push({ filename: q.filename, blob: q.data instanceof Blob, type: q.data && q.data.type, size: q.data && q.data.size });
          return window.__dlMode === 'ok' ? Promise.resolve({ status: 'saved' }) : Promise.reject({ code: window.__dlMode, message: 'refused' }); } });
        window.claude = Object.freeze({ use: (n) => Promise.resolve(n === 'downloads' ? dl : null) }); });
      await pg.goto(URL); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"', null, { timeout: 30000 }); await pg.waitForTimeout(1200);
      await pg.evaluate('setTab("notes")'); await pg.waitForTimeout(1200);
      const dlName = async (sel) => { const p = pg.waitForEvent('download', { timeout: claude ? 4000 : 15000 }).then((d) => d.suggestedFilename(), () => null); await pg.click(sel); await pg.waitForTimeout(400); return p; };
      await pg.click('#nbPng'); await pg.waitForSelector('#nbPngDl', { timeout: 8000 }); await pg.waitForTimeout(500);   // the dialog settles (a click on a link that is being replaced downloads nothing)
      const png = await dlName('#nbPngDl');
      await pg.evaluate(async () => { document.getElementById('nbPngX').click(); await nbPutMedia({ id: nbId(), page: NB.cur.id, kind: 'image', mime: 'image/png', blob: new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' }), dur: 0, t: Date.now() }); await nbLoadMedia(); });
      const att = await dlName('#nbList a[data-nbm]');
      if (!claude) ok(png === 'birjis-note.png' && att === 'birjis-image-1.png', `${T}: «تنزيل» downloads the page picture and the attachment as before ` + JSON.stringify({ png, att }));
      else {
        const sv = await pg.evaluate('window.__saves');
        ok(png === null && att === null && sv.length === 2 && sv[0].filename === 'birjis-note.png' && sv[0].blob && sv[0].type === 'image/png' && sv[0].size > 1000 && sv[1].filename === 'birjis-image-1.png' && sv[1].blob && sv[1].size === 8,
          `${T}: «تنزيل» saves through the downloads capability (no browser download) ` + JSON.stringify({ png, att, sv }));
        await pg.evaluate('window.__dlMode="rate_limited"'); await pg.click('#nbList a[data-nbm]'); await pg.waitForTimeout(300);
        const st = await pg.evaluate('document.getElementById("nbSt").textContent');
        await pg.evaluate('window.__dlMode="declined"; nbStatus("")'); await pg.click('#nbList a[data-nbm]'); await pg.waitForTimeout(300);
        const st2 = await pg.evaluate('document.getElementById("nbSt").textContent');
        ok(/طلب حفظ آخر مفتوح/.test(st) && st2 === '', `${T}: a busy save says so, a declined one says nothing ` + JSON.stringify({ st, st2 }));
        // an attachment's file name ends in its type's extension (an iPhone video is .mov, not .quicktime), and a type the page cannot
        // hand over (rejected_extension: .ogg, .heic; not_signed: a .mov it did not sign) says so
        const ext = await pg.evaluate('["video/quicktime","audio/mpeg","audio/mp4;codecs=mp4a.40.2","image/svg+xml","audio/ogg;codecs=opus","video/webm;codecs=vp9","image/jpeg","image/png"].map(nbExt).join()');
        await pg.evaluate(async () => { await nbPutMedia({ id: nbId(), page: NB.cur.id, kind: 'video', mime: 'video/quicktime', blob: new Blob([new Uint8Array(16)], { type: 'video/quicktime' }), dur: 0, t: Date.now() }); await nbLoadMedia(); });
        const mov = await pg.evaluate('(document.querySelector("#nbList a[data-nbm][download$=\\".mov\\"]")||{getAttribute:()=>null}).getAttribute("download")');
        await pg.evaluate('window.__dlMode="rejected_extension"; nbStatus("")'); if (mov) await pg.click('#nbList a[data-nbm][download$=".mov"]'); await pg.waitForTimeout(300);
        const st3 = await pg.evaluate('document.getElementById("nbSt").textContent'), last = await pg.evaluate('window.__saves[window.__saves.length-1].filename');
        ok(ext === 'mov,mp3,m4a,svg,ogg,webm,jpeg,png' && /^birjis-video-\d+\.mov$/.test(mov || '') && last === mov && /لا يُحفظ داخل هذه الصفحة/.test(st3), `${T}: an attachment is named by its type's extension, and a type the page cannot hand over says so ` + JSON.stringify({ ext, mov, last, st3 }));
      }
    } catch (e) { fails.push(`${T}: ${String(e).slice(0, 240)}`); }
    errs.forEach((e) => fails.push(`${T}: ${e}`)); await ctx.close(); }
  // Meyslon's first-visit greeting covers no control and no heading (the lessons tab: the book cards, the lesson's pills and lock box);
  // with no free place it waits unseen, while a caption the student asked for keeps its usual place
  for (const [w, h] of [[390, 844], [1280, 800]]) { const T = `greeting ${w}px`;
    const ctx = await b.newContext({ viewport: { width: w, height: h } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push('page error: ' + String(e).slice(0, 200)));
    try {
      await pg.route('**/api/auth/me', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ME) }));
      await pg.addInitScript(() => { try { localStorage.setItem('atlas-bob-seen', '1'); } catch (e) {} });   // no greeting of its own: the test shows it
      await pg.goto(URL); await pg.waitForFunction('typeof setTab==="function"&&typeof bobHostShow==="function"&&typeof LRN!=="undefined"', null, { timeout: 30000 }); await pg.waitForTimeout(1200);
      const at = () => pg.evaluate(() => { const c = document.getElementById('bobCap'); if (!c || c.hidden) return { st: 'hidden' }; if (getComputedStyle(c).visibility === 'hidden') return { st: 'waiting', sy: Math.round(scrollY) };
        const q = c.getBoundingClientRect(), under = [];
        document.querySelectorAll('button,a[href],input,select,textarea,summary,[role="button"],[role="tab"],.acLockBox,h1,h2,h3,h4').forEach((e) => { if (e.closest('#bobW,#bobCap,#bobTab')) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return;
          if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 0 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 0) under.push(e.tagName + ':' + (e.textContent || '').trim().slice(0, 24)); });
        return { st: 'shown', box: [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)], under }; });
      const G = await pg.evaluate('"أهلاً بك! أنا ميسلون، مهندسك. اضغط عليّ وأنا أساعدك."');
      await pg.evaluate('setTab("learn")'); await pg.waitForFunction('LESSONS.c7e&&LESSONS.c7e.length>5', null, { timeout: 15000 }); await pg.waitForTimeout(900);
      await pg.evaluate('scrollTo(0,0)'); await pg.waitForTimeout(300);
      await pg.evaluate((g) => bobHostShow(g, 'greet', 0), G); await pg.waitForTimeout(400); const a1 = await at();   // the book cards
      await pg.evaluate('lrnOpen("c7e",5,false)'); await pg.waitForTimeout(500); await pg.evaluate(() => { const e = document.getElementById('lArt'); if (e) e.scrollIntoView({ block: 'start' }); });   // a Cessna lesson: its pills, then its text
      await pg.waitForFunction(() => { const c = document.getElementById('bobCap'); return c && !c.hidden && getComputedStyle(c).visibility !== 'hidden'; }, null, { timeout: 6000 }).catch(() => {}); const a2 = await at();
      await pg.evaluate(() => { const e = document.querySelector('.lbk[data-book="c7e"]'); if (e) e.scrollIntoView({ block: 'end' }); }); await pg.waitForTimeout(900); const a3 = await at();
      const all = [a1, a2, a3];
      ok(all.every((a) => a.st !== 'hidden') && all.every((a) => a.st !== 'shown' || !a.under.length) && a2.st === 'shown', `${T}: the greeting covers no control or heading, and shows beside a lesson's text ` + JSON.stringify(all));
      await pg.evaluate(() => bobHostShow('', '')); await pg.evaluate(() => bobHostShow('سؤالك وصلني.', 'cap', 0)); await pg.waitForTimeout(300); const c1 = await at();
      ok(c1.st === 'shown', `${T}: a caption the student asked for is never held back ` + JSON.stringify(c1));
      await pg.evaluate(() => bobHostShow('', ''));
    } catch (e) { fails.push(`${T}: ${String(e).slice(0, 240)}`); }
    errs.forEach((e) => fails.push(`${T}: ${e}`)); await ctx.close(); }
  // the Netlify free-plan badge (tests/lib/nl_badge.cjs fakes it as Netlify adds it: iframe#nl-badge-frame, fixed at the bottom right,
  // 201x64 once loaded). With it the bottom navigation's buttons (and the flight's and the full-screen 3D view's controls) must stay
  // tappable, without it the page must be as before, and when the badge goes away the navigation goes back down.
  const { NLFAKE } = require('./lib/nl_badge.cjs');
  for (const [w, h] of [[390, 844], [360, 640], [360, 576]]) { const T = `Netlify badge ${w}x${h}`;
    const navAt = (pg) => pg.evaluate(() => [...document.querySelectorAll('.uiNav .tg')].filter((x) => x.offsetWidth).map((x) => { const r = x.getBoundingClientRect(); return { g: x.dataset.g || x.id, t: x.textContent.trim(), r: [r.left, r.top, r.right, r.bottom].map(Math.round) }; }));
    const covered = (pg) => pg.evaluate(() => { const f = document.getElementById('nl-badge-frame'); if (!f) return ['no badge']; const fr = f.getBoundingClientRect(), out = [];
      for (const e of document.querySelectorAll('button,a[href],input,select,textarea,summary,[role="button"],[role="tab"],.fth')) { const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
        const l = Math.max(r.left, fr.left), t = Math.max(r.top, fr.top), rr = Math.min(r.right, fr.right), bb = Math.min(r.bottom, fr.bottom); if (rr - l < 1 || bb - t < 1) continue;
        f.style.visibility = 'hidden'; const x = document.elementFromPoint((l + rr) / 2, (t + bb) / 2); f.style.visibility = ''; if (x && (x === e || e.contains(x))) out.push(e.tagName + (e.id ? '#' + e.id : '') + ':' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 20)); }
      return out; });
    for (const badge of [false, true]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }), pg = await ctx.newPage(), errs = [], TB = `${T} ${badge ? 'with the badge' : 'without it'}`;
      pg.on('pageerror', (e) => errs.push('page error: ' + String(e).slice(0, 200)));
      try {
        await pg.route('**/api/auth/me', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ME) }));
        await pg.route('**/api/**', r => r.request().url().includes('/api/auth/me') ? r.fallback() : r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
        if (badge) await pg.addInitScript(NLFAKE);
        await pg.goto(URL, { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"', null, { timeout: 30000 }); await pg.waitForTimeout(1500);
        await pg.evaluate('setTab("home")'); await pg.waitForTimeout(600);
        const st = await pg.evaluate(() => ({ cls: document.documentElement.classList.contains('nlBadge'), v: document.documentElement.style.getPropertyValue('--nl-badge-h'), pb: getComputedStyle(document.querySelector('.uiNav')).paddingBottom,
          f: (() => { const f = document.getElementById('nl-badge-frame'); if (!f) return null; const r = f.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); })() }));
        const nav = await navAt(pg);
        if (!badge) { ok(!st.cls && !st.v && st.pb === '0px' && !st.f && nav.length === 6 && nav.every((n) => n.r[3] === h), `${TB}: no html.nlBadge, no --nl-badge-h, the navigation's six buttons sit on the bottom edge as before ${JSON.stringify({ st, nav })}`); }
        else {
          ok(st.cls && st.v === '64px' && st.pb === '64px' && JSON.stringify(st.f) === JSON.stringify([w - 201, h - 64, w, h]), `${TB}: the page measured the badge (html.nlBadge, --nl-badge-h 64px) and the navigation reserves its height ${JSON.stringify(st)}`);
          const hits = await pg.evaluate((nav) => nav.map((n) => { const x = (n.r[0] + n.r[2]) / 2, y = (n.r[1] + n.r[3]) / 2, e = document.elementFromPoint(x, y), btn = e && e.closest('.uiNav .tg'); return btn ? btn.dataset.g || btn.id : (e ? e.tagName + '#' + e.id : 'none'); }), nav);
          ok(nav.length === 6 && hits.join() === nav.map((n) => n.g).join() && nav.every((n) => n.r[3] <= h - 64), `${TB}: the centre of every navigation button hits that button, all above the badge ${JSON.stringify({ hits, nav: nav.map((n) => n.t + ' ' + n.r.join(',')) })}`);
          const tapped = [];
          for (const g of ['plane', 'learn', 'home']) { const n = nav.find((x) => x.g === g); await pg.touchscreen.tap((n.r[0] + n.r[2]) / 2, (n.r[1] + n.r[3]) / 2); await pg.waitForTimeout(900); tapped.push([g, await pg.evaluate('document.body.dataset.dest')]); }
          ok(tapped.every(([g, d]) => g === d), `${TB}: tapping «الطائرة», «تعلّم» and «الرئيسية» switches the tab ${JSON.stringify(tapped)}`);
          const c0 = await covered(pg);
          await pg.evaluate('setTab("parts")'); await pg.waitForTimeout(1500); const c1 = await covered(pg);
          // a part's card on a phone (the collapsed sheet; 180 cardClearDock), opened with the page at the top: every button of the 3D
          // view's dock still takes a tap (until 2026-12-06 the badge's strip lifted the sheet over Reset, Explode, X-ray, More, Full
          // screen and Note at 360x640)
          await pg.evaluate('window.scrollTo(0,0); select(Object.keys(PARTS)[3])'); await pg.waitForTimeout(1500);
          const dk = await pg.evaluate(() => { const c = document.getElementById('card'), d = document.querySelector('#view .dock'), dr = d.getBoundingClientRect();
            return { open: !c.hidden && !c.classList.contains('uiFull'), cls: c.className, card: Math.round(c.getBoundingClientRect().top), dock: Math.round(dr.bottom), y: Math.round(scrollY),
              out: [...d.querySelectorAll('button')].filter((x) => x.offsetWidth).map((x) => { const r = x.getBoundingClientRect(), X = (r.left + r.right) / 2, Y = (r.top + r.bottom) / 2; if (X < dr.left || X > dr.right) return null;
                const hit = document.elementFromPoint(X, Y); return [x.id || x.textContent.trim().slice(0, 10), hit === x || x.contains(hit)]; }).filter(Boolean) }; });
          await pg.evaluate('clearSel()'); await pg.waitForTimeout(300);
          ok(dk.open && dk.out.length >= 5 && dk.out.every((x) => x[1]), `${TB}: a part's card open (the collapsed sheet), every button of the 3D view's dock takes a tap at its centre ${JSON.stringify(dk)}`);
          await pg.evaluate('setTab("learn"); uiPeekOn()'); await pg.waitForTimeout(1200); const c2 = await covered(pg);
          await pg.evaluate('uiPeekOff(); setAc("c172"); setTab("ckpt")'); await pg.waitForTimeout(1500); const c4 = await covered(pg), ck = await pg.evaluate('({ on: CK3.on, bottom: Math.round(CK3.el.getBoundingClientRect().bottom) })'); await pg.evaluate('setTab("home")'); await pg.waitForTimeout(500);
          ok(ck.on && ck.bottom <= h - 64 && !c4.length, `${TB}: the 3D cockpit ends above the badge ${JSON.stringify([ck, c4])}`);
          // the app's own flight of the Cessna, behind ?flat=1, on a page of its own
          const pf = await ctx.newPage(); pf.on('pageerror', (e) => errs.push('page error (flat): ' + String(e).slice(0, 200))); await pf.route('**/api/**', (r) => r.request().url().includes('/api/auth/me') ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ME) }) : r.fulfill({ status: 404, contentType: 'application/json', body: '{}' })); await pf.addInitScript(NLFAKE);
          await pf.goto(URL + '?flat=1', { waitUntil: 'load' }); await pf.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"', null, { timeout: 30000 }); await pf.waitForTimeout(1500);
          await pf.evaluate('FLY.opts.ac="c172"; FLY.opts.scn="approach"; FLY.opts.hints=false; setTab("fly"); document.querySelector("#flyGo").click()'); await pf.waitForTimeout(4500); const c3 = await covered(pf);
          // the Cessna panel's flap switch (186n c7GaLay): both tap zones lie above the throttle slider, and a tap at their centre moves
          // the flaps one detent, never the throttle (until 2026-12-06 the badge's strip put the throttle over the "+" half at 360x640,
          // and a tap there set the throttle to 97%)
          const fl = [];
          for (const want of [-1, 1]) {
            const z = await pf.evaluate((want) => { const e = [...document.querySelectorAll('#fdLay .fdz')].find((x) => !x.hidden && x.offsetWidth && x.dataset.k === (want < 0 ? 'a:flapup' : 'a:flapdn')); if (!e) return null;
              const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, hit = document.elementFromPoint(x, y), t = document.getElementById('fThr').getBoundingClientRect();
              return { x, y, self: hit === e, hit: hit ? hit.tagName + '#' + hit.id : null, clear: r.bottom <= t.top || r.right <= t.left, lever: FLY.s.lever, f: FLY.s.flapsT }; }, want);
            if (!z) { fl.push('no zone ' + want); continue; }
            await pf.touchscreen.tap(z.x, z.y); await pf.waitForTimeout(400); const a = await pf.evaluate('({ lever: FLY.s.lever, f: FLY.s.flapsT })');
            fl.push({ want, self: z.self, hit: z.hit, clear: z.clear, lever: [z.lever, a.lever], f: [z.f, a.f] }); }
          ok(fl.length === 2 && fl.every((x) => x.self && x.clear && x.lever[0] === x.lever[1] && x.f[1] === x.f[0] + x.want), `${TB}: the Cessna panel's flap switch: both tap zones sit above the throttle, and a tap at their centre moves the flaps one detent (− then +), not the throttle ${JSON.stringify(fl)}`);
          await pf.close();
          ok(!c0.length && !c1.length && !c2.length && !c3.length, `${TB}: nothing of ours under the badge on Home, the 3D view, the full-screen 3D layer or in flight ${JSON.stringify({ c0, c1, c2, c3 })}`);
          await pg.evaluate('setTab("home"); document.getElementById("nl-badge-frame").remove()'); await pg.waitForTimeout(600);
          const back = await pg.evaluate(() => ({ cls: document.documentElement.classList.contains('nlBadge'), pb: getComputedStyle(document.querySelector('.uiNav')).paddingBottom }));
          const nav2 = await navAt(pg);
          ok(!back.cls && back.pb === '0px' && nav2.every((n) => n.r[3] === h), `${TB}: when the badge goes away the navigation goes back to the bottom edge ${JSON.stringify({ back, nav2: nav2.map((n) => n.r[3]) })}`);
        }
      } catch (e) { fails.push(`${TB}: ${String(e).slice(0, 240)}`); }
      errs.forEach((e) => fails.push(`${TB}: ${e}`)); await ctx.close(); } }
  // sign-in gate for a visitor (no session)
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), pg = await ctx.newPage();
    await pg.route('**/api/auth/me', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":null,"config":{}}' }));
    await pg.goto(URL); await pg.waitForTimeout(3000);
    const gate = await pg.evaluate('!!document.getElementById("acGate")&&!document.getElementById("acGate").hidden');
    const meta = await pg.evaluate('(document.querySelector("meta[name=birjis-acct]")||{}).content||""');
    ok(meta !== 'login' || gate, `visitor: sign-in screen shows first (meta ${meta || 'none'})`); if (SHOTS) await pg.screenshot({ path: `${SHOTS}/mobile-00-signin.png` }); await ctx.close(); }
  await b.close(); srv.close();
  oks.forEach(x => console.log('ok  ', x)); fails.forEach(x => console.log('FAIL', x));
  console.log(fails.length ? `REGRESSION FAILED: ${fails.length} problem(s)` : `REGRESSION OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
