// Smoke test of the deploy package (dist/site): every section is opened in Arabic and English at 360 px and 1280 px.
// It FAILS on any console error or uncaught page error, on a section that does not open or stays empty, and when the 3D view does not start.
// The airliners are hidden (src/js/000-visible.js), so their three tabs are not among the sections; a last pass shows them, as the kept
// content must stay sound: those tabs on the 737 and one A380 flight.
// The Cessna's Cockpit and Flight sections are one 3D cockpit in a frame (186t; here tests/lib/ck_stub.html stands in it, the page itself has its
// own tests); then the same page with ?flat=1 opens the old two sections and the old flights, which are kept.
// It only WARNS (listed at the end) about horizontal overflow: fixing those is the mobile step of the plan.
// usage: node tests/smoke.js [--quick]     (after ./build.sh && python3 tools/mksite.py; three.js and the fonts are served locally, no network)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname), SITE = process.env.SMOKE_SITE || ROOT + '/dist/site',   // SMOKE_SITE: another folder to test (used to prove the test fails on a broken page)
   three = fs.readFileSync(ROOT + '/node_modules/three/build/three.min.js');
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.js': 'application/javascript', '.woff2': 'font/woff2' };
const quick = process.argv.includes('--quick');
const SELFHOSTED = fs.existsSync(SITE + '/vendor/three-r128.min.js');   // step 3: three.js and the fonts are files of the site
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const STUB = p === '/c172/flight/', f = STUB ? __dirname + '/lib/ck_stub.html' : path.join(SITE, p);
    if ((!STUB && !f.startsWith(SITE)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const URL = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const fails = [], warns = []; let opened = 0;
  for (const lang of ['ar', 'en']) for (const [w, h] of [[360, 740], [1280, 800]]) {
    const tag = `${lang} ${w}px`, ctx = await b.newContext({ viewport: { width: w, height: h } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push('page error: ' + String(e).slice(0, 200))); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    if (!SELFHOSTED) await pg.route('**/three.min.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: three }));   // an older package (SMOKE_SITE) still loads it from cdnjs
    await pg.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await pg.route('**/api/auth/me', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":{"email":"t@example.com","name":"","paidUntil":0,"active":false,"admin":false,"google":false,"password":true},"config":{}}' }));   // a signed-in student without a subscription (the sign-in screen stays away)
    const ext = []; pg.on('request', q => { const u = q.url(); if (!u.startsWith(URL) && !u.startsWith('data:') && !u.startsWith('blob:')) ext.push(u); });
    const flush = where => { errs.splice(0).forEach(e => fails.push(`${tag} [${where}] ${e}`)); };
    try {
      await pg.goto(URL, { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"', null, { timeout: 30000 }); await pg.waitForTimeout(1500);
      if (lang === 'en') { await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(900); }
      const st = await pg.evaluate('({lang:document.documentElement.lang,three:!!window.THREE,gl:typeof GLOK!=="undefined"&&GLOK})');
      if (SELFHOSTED && await pg.evaluate('document.fonts.ready.then(()=>[...document.fonts].some(f=>f.family.includes("IBM Plex Sans Arabic")&&f.status==="loaded"))') !== true) fails.push(`${tag}: the self-hosted Arabic font did not load`);
      if (st.lang !== lang) fails.push(`${tag}: <html lang> is "${st.lang}"`); if (!st.three || !st.gl) fails.push(`${tag}: the 3D view did not start (three ${st.three}, WebGL ${st.gl})`);
      flush('load');
      const tabs = await pg.evaluate('[...new Set([...document.querySelectorAll("[data-tab]")].map(e=>e.dataset.tab))].filter(t=>typeof TAB_HIDE==="undefined"||!TAB_HIDE.includes(t))');
      if (tabs.length < 16) fails.push(`${tag}: only ${tabs.length} sections to open (${tabs})`);
      const sections = async (list) => { for (const t of list) {
        try { await pg.evaluate(`setTab(${JSON.stringify(t)})`); } catch (e) { fails.push(`${tag}: section "${t}" threw: ${String(e).slice(0, 160)}`); continue; }   // go on with the other sections
        await pg.waitForTimeout(quick ? 350 : 700);
        if (await pg.evaluate('CK3.on')) await pg.waitForFunction('CK3.api&&CK3.api.state().on', null, { timeout: 10000 }).catch(() => {});
        const r = await pg.evaluate('({tab:S.tab,text:(CK3.on?CK3.api&&CK3.fr.contentDocument.body:document.getElementById("tp")||document.body).innerText.trim().length,frame:CK3.on,over:document.documentElement.scrollWidth>innerWidth+1})');
        if (r.tab !== t) fails.push(`${tag}: section "${t}" did not open (still "${r.tab}")`); else if (r.text < 20) fails.push(`${tag}: section "${t}" is empty`); else if (r.frame !== (list === tabs && (t === 'ckpt' || t === 'fly'))) fails.push(`${tag}: section "${t}": the 3D cockpit is ${r.frame ? '' : 'not '}in its place`); else opened++;
        if (r.over) warns.push(`${tag}: section "${t}" scrolls sideways`); flush(t);
        if (lang === 'en' && t === 'learn') {   // the book list: a sub-line that only repeats the translated name is hidden
          const dup = await pg.evaluate(`[...document.querySelectorAll('.lbk')].filter(k=>{ const n=k.querySelector('b'), s=k.querySelector('small'); return n&&s&&s.offsetParent&&n.textContent.trim().toLowerCase()===s.textContent.trim().toLowerCase(); }).map(k=>k.querySelector('b').textContent.trim()).slice(0,4)`);
          if (dup.length) fails.push(`${tag}: book names repeated under themselves: ${dup.join(' | ')}`); }
      } };
      await sections(tabs);
      await pg.evaluate('setTab("parts"); select(Object.keys(PARTS).filter(id=>partVisible(id))[3])'); await pg.waitForTimeout(700);
      if (!(await pg.evaluate('!document.getElementById("card").hidden'))) fails.push(`${tag}: the part card did not open`); flush('part card');
      // the old flat cockpit and the old flight, kept behind the flag
      await pg.goto(URL + '?flat=1', { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"', null, { timeout: 30000 }); await pg.waitForTimeout(1500);
      if (lang === 'en') { await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(900); } flush('load ?flat=1'); await sections(['ckpt', 'fly']);
      if (!quick && ((lang === 'ar' && w === 360) || (lang === 'en' && w === 1280))) {   // one flight per language: start on the runway, look, stop
        await pg.evaluate('setTab("fly"); FLY.opts.scn="takeoff"; FLY.opts.hints=false; document.querySelector("#flyGo").click()'); await pg.waitForTimeout(3000);
        if (!(await pg.evaluate('FLY.on===true&&!!FLY.s'))) fails.push(`${tag}: the flight did not start`);
        await pg.evaluate('flySetView("chase")'); await pg.waitForTimeout(700); await pg.evaluate('flyStop()'); await pg.waitForTimeout(500); flush('flight');
        // the Cessna 172 (D7): the same start, look and stop; in English no Arabic shows in its flight overlay
        // (D8) nor in its setup form's scenario cards and help, its «?» panel and its controller strip (the overlay scan below covers them)
        if (lang === 'en') { await pg.evaluate('setTab("fly")'); await pg.waitForTimeout(500);
          await pg.evaluate('(document.querySelector(\'[data-fo="ac"][data-fv="c172"]\')||{click(){}}).click(); const d=document.querySelector(".fhelpd"); if(d) d.open=true'); await pg.waitForTimeout(500);
          const leak = await pg.evaluate(`[...document.querySelectorAll('.flysetup [data-fo="scn"] small, .flysetup .fhelpd li')].filter(e=>e.offsetParent&&/[\\u0600-\\u06FF]/.test(e.textContent)).map(e=>e.textContent.trim().slice(0,50)).slice(0,6)`);
          if (leak.length) fails.push(`${tag}: Arabic in the English Cessna setup: ${leak.join(' | ')}`); }
        await pg.evaluate('setTab("fly"); FLY.opts.ac="c172"; FLY.opts.scn="takeoff"; FLY.opts.hints=false; document.querySelector("#flyGo").click()'); await pg.waitForTimeout(3000);
        if (!(await pg.evaluate('FLY.on===true&&FLY.key==="c172"&&!!FLY.s'))) fails.push(`${tag}: the Cessna flight did not start`);
        if (lang === 'en') { await pg.evaluate('flyAction("help")'); await pg.waitForTimeout(500);
          const leak = await pg.evaluate(`(()=>{ const o=document.getElementById("fly"), out=[]; if(!o) return out; const tw=document.createTreeWalker(o,NodeFilter.SHOW_TEXT); let n;
            while((n=tw.nextNode())){ const e=n.parentElement; if(e&&(e.offsetParent||getComputedStyle(e).position==="fixed")&&/[\\u0600-\\u06FF]/.test(n.nodeValue)) out.push(n.nodeValue.trim().slice(0,50)); } return out.slice(0,6); })()`);
          await pg.evaluate('flyAction("help")');
          if (leak.length) fails.push(`${tag}: Arabic in the English Cessna flight: ${leak.join(' | ')}`); }
        await pg.evaluate('flySetView("chase")'); await pg.waitForTimeout(700); await pg.evaluate('flyStop()'); await pg.waitForTimeout(500); flush('c172 flight');
      }
    } catch (e) { fails.push(`${tag}: ${String(e).slice(0, 200)}`); }
    if (SELFHOSTED && ext.length) fails.push(`${tag}: requests to other hosts: ${[...new Set(ext.map(u => u.split('/').slice(0, 3).join('/')))].join(' ')}`);
    console.log(`${tag}: done`); await ctx.close();
  }
  // the kept airliners, shown for this pass only
  { const tag = 'all aircraft', ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }), pg = await ctx.newPage();
    pg.on('pageerror', e => fails.push(`${tag}: page error: ${String(e).slice(0, 200)}`)); pg.on('console', m => { if (m.type() === 'error') fails.push(`${tag}: console: ${m.text().slice(0, 200)}`); });
    await pg.addInitScript(() => { window.BIRJIS_VIS = ['a380', 'b747', 'b737', 'c172']; });
    await pg.route('**/api/auth/me', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":{"email":"t@example.com","name":"","paidUntil":0,"active":false,"admin":false,"google":false,"password":true},"config":{}}' }));
    try { await pg.goto(URL, { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"', null, { timeout: 30000 }); await pg.waitForTimeout(1500); await pg.evaluate('setAc("b737")'); await pg.waitForTimeout(700);
      for (const t of ['mat', 'ctl', 'sim']) { await pg.evaluate(`setTab("${t}")`); await pg.waitForTimeout(700); const r = await pg.evaluate('({tab:S.tab,n:document.getElementById("tp").innerText.trim().length})'); if (r.tab !== t || r.n < 20) fails.push(`${tag}: section "${t}" did not open ${JSON.stringify(r)}`); else opened++; }
      if (!quick) { await pg.evaluate('setTab("fly"); FLY.opts.ac="a380"; FLY.opts.scn="takeoff"; FLY.opts.hints=false; document.querySelector("#flyGo").click()'); await pg.waitForTimeout(3000); if (!(await pg.evaluate('FLY.on===true&&FLY.key==="a380"&&!!FLY.s'))) fails.push(`${tag}: the A380 flight did not start`); await pg.evaluate('flyStop()'); await pg.waitForTimeout(500); }
    } catch (e) { fails.push(`${tag}: ${String(e).slice(0, 200)}`); } console.log(`${tag}: done`); await ctx.close(); }
  await b.close(); srv.close();
  warns.forEach(x => console.log('WARN', x)); fails.forEach(x => console.log('FAIL', x));
  console.log(fails.length ? `SMOKE FAILED: ${fails.length} problem(s)` : `SMOKE OK: ${opened} section openings, 0 console errors, ${warns.length} warning(s)`); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
