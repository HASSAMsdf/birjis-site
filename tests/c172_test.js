// The Cessna 172 as the fourth aircraft of the app, in the plain Claude copy (dist/aircraft-atlas.html: no server, no /c172/ pages):
// the selector has four buttons (A380, 747, 737, 172: the 172 last) and no separate «Cessna 172» button; the 172 button picks the
// Cessna in the app's own viewer and draws its model; a part card opens with its free part and says the full card is on the Birjis
// website (no lock, no request); the Cockpit tab shows the Cessna's cockpit (explore free; the other modes «على موقع بيرجس»); the
// airliners come back; the Lessons tab has the Cessna's two books after the library's, titles only (for the owner too); it fits
// 1280, 360 and 320 px; it speaks English; and with no 3D the Cessna's 2D drawing is there. Screenshots go to tests/c172_out/ for a human look. (The old 3D-only dialog and its test are in legacy/.)
// The copy loads three.js r128 from cdnjs and the fonts from Google: both are answered here from node_modules (no network).
// usage: node tests/c172_test.js        (after ./build.sh)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname), APP = ROOT + '/dist/aircraft-atlas.html', OUT = __dirname + '/c172_out', THREE = fs.readFileSync(ROOT + '/node_modules/three/build/three.min.js');
const PROP = JSON.parse(fs.readFileSync(ROOT + '/content/catalog/parts.json', 'utf8')).parts.find((p) => p.id === 'propeller');
const TYPES = { '.html': 'text/html; charset=utf-8' };
const { LOD_PROBE } = require('./lib/lod_probe.cjs');   // lesson of the day, the plan and the journey vs the Cessna lessons this copy shows
const fails = []; let n = 0; const ok = (c, what) => { n++; if (!c) { fails.push(what); console.log('FAIL', what); } };
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]);
    if (p !== '/' && p !== '/index.html') { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'Content-Type': TYPES['.html'] }); fs.createReadStream(APP).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const URL = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(w, o = {}) {
    const ctx = await b.newContext({ viewport: { width: w, height: o.h || 820 } }), pg = await ctx.newPage(), errs = [], api = [];
    pg.on('pageerror', e => errs.push('page error: ' + String(e).slice(0, 200)));
    pg.on('console', m => { if (m.type() === 'error' && !(o.allowNet && /Failed to load resource/.test(m.text()))) errs.push('console: ' + m.text().slice(0, 200)); });
    pg.on('request', q => { if (/\/api\//.test(q.url())) api.push(q.url()); });
    await pg.addInitScript(() => { try { localStorage.setItem('birjis-preview-user', JSON.stringify({ email: 't@example.com', name: '', paidUntil: 0, active: false, admin: false, google: false, password: false, preview: true })); } catch (e) {} });   // the Claude copy's preview sign-in, already done on this device (186c acPvUser)
    await pg.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: THREE }));
    await pg.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    if (o.setup) await o.setup(pg);
    await pg.goto(URL, { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof setAcSoft==="function"&&typeof c7State==="function"', null, { timeout: 30000 }); await pg.waitForTimeout(900);
    if (await pg.evaluate('!!document.querySelector(\'meta[name="birjis-acct"]\')||typeof c7Where!=="function"||!!c7Where()')) errs.push('this is not the plain Claude copy (c7Where must be null)');
    if (o.en) { await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(500); }
    return { ctx, pg, errs, api };
  }
  const done = async (S, tag) => { S.errs.forEach(e => ok(false, `${tag}: ${e}`)); ok(!S.api.length, `${tag}: no request to a server (${S.api.slice(0, 2).join(' ')})`); await S.ctx.close(); };
  const pick = async (pg, ac) => { await pg.click(`.top .seg [data-ac="${ac}"]`); await pg.waitForFunction(`S.ac===${JSON.stringify(ac)}&&(!GLOK||(GL.dbg()&&GL.dbg().key===${JSON.stringify(ac)}))`, null, { timeout: 30000 }); await pg.waitForTimeout(900); };
  /* share of the view's pixels that change when the aircraft is hidden: the model is drawn (GL.snap renders and copies in the same task) */
  const drawn = pg => pg.evaluate(() => { const B = GL.dbg(), px = () => { const c = GL.snap(240); return c ? c.getContext('2d').getImageData(0, 0, c.width, c.height).data : null; };
    B.root.visible = false; const a = px(); B.root.visible = true; const c = px(); GL.kick(); if (!a || !c) return 0;
    let k = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]) > 40) k++; return k / (a.length / 4); });

  for (const [w, tag] of [[1280, 'desktop'], [360, 'phone'], [320, 'small phone']]) {
    const S = await open(w), pg = S.pg;
    try {
      const seg = await pg.evaluate('[...document.querySelectorAll(".top .seg button")].map(b=>b.dataset.ac)');
      ok(JSON.stringify(seg) === '["a380","b747","b737","c172"]' && await pg.evaluate('!document.getElementById("c7Btn")'), `${tag}: the selector has four aircraft, the 172 last, and no separate Cessna button ${JSON.stringify(seg)}`);
      ok(!(await pg.evaluate('(b=>{const p=b.style.overflowX;b.style.overflowX="visible";const w=document.documentElement.scrollWidth;b.style.overflowX=p;return w})(document.body)>innerWidth+1')), tag + ': the header fits without sideways scroll');
      const r = await pg.evaluate('(r=>[r.left,r.right,r.width,r.height])(document.querySelector(\'.top .seg [data-ac="c172"]\').getBoundingClientRect())');
      ok(r[0] >= 0 && r[1] <= w && r[2] > 20 && r[3] >= 30, `${tag}: the 172 button is on the screen and big enough to tap ${r.map(Math.round)}`);
      await pg.evaluate('setTab("parts")'); await pg.waitForTimeout(400);
      await pick(pg, 'c172');
      const st = await pg.evaluate('({ac:S.ac, key:GL.dbg()&&GL.dbg().key, gl:GLOK, pressed:[...document.querySelectorAll(".top .seg [aria-pressed=true]")].map(b=>b.dataset.ac), vis:Object.keys(PARTS).filter(partVisible).length})');
      ok(st.ac === 'c172' && st.key === 'c172' && st.gl && JSON.stringify(st.pressed) === '["c172"]' && st.vis === 100, `${tag}: the 172 button picks the Cessna in the app's viewer, 3D on, its 100 parts ${JSON.stringify(st)}`);
      const share = await drawn(pg); ok(share > 0.02, `${tag}: the Cessna model is drawn (${(share * 100).toFixed(1)}% of the view)`);
      await pg.screenshot({ path: `${OUT}/c172-${tag.replace(/ /g, '-')}.png` });
      await pg.evaluate('select("c7_propeller")'); await pg.waitForTimeout(800);
      const c = await pg.evaluate('({open:!document.getElementById("card").hidden, t:document.getElementById("cTitle").textContent, sum:document.getElementById("cSum").textContent, det:document.getElementById("c7Det").innerText, lock:!!document.querySelector("#card .acLock"), st:c7State("part","propeller")})');
      ok(c.open && c.t === PROP.name_ar && c.sum.length > 20 && !c.lock, `${tag}: the propeller's card opens with its name and function, no lock ${JSON.stringify([c.t, c.sum.slice(0, 40)])}`);
      ok(c.st === 'absent' && /البطاقة الكاملة على موقع بيرجس/.test(c.det), `${tag}: the detailed card is «على موقع بيرجس» in this copy ${JSON.stringify(c.det.slice(0, 60))}`);
      const ai = await pg.evaluate('ailDocText({k:"part",id:"c7_propeller"},{})');
      ok(/البطاقة الكاملة على موقع بيرجس/.test(ai) && !/للمشتركين/.test(ai), `${tag}: the offline AI says where the card is in the same words: ${JSON.stringify(ai.split('\n').slice(-1)[0].slice(0, 60))}`);
      await pg.screenshot({ path: `${OUT}/c172-${tag.replace(/ /g, '-')}-card.png` });
      // the Cockpit tab: the Cessna's own cockpit (186k) in a shadow root; explore works; for a visitor the quiz and the checklist are
      // locked with «على موقع بيرجس»; the owner (simulated here) opens them, but the checklist's texts are not in this copy
      await pg.evaluate('setTab("ckpt")'); await pg.waitForTimeout(800);
      const k = await pg.evaluate(() => { const sr = (document.querySelector('#tp .ck7host') || {}).shadowRoot; if (!sr) return null; sr.querySelector('.hs[data-id]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return { hs: sr.querySelectorAll('.hs').length, card: !sr.querySelector('#ckCard').hidden, airliner: !!document.querySelector('#tp .ck'), wide: (b=>{const p=b.style.overflowX;b.style.overflowX="visible";const w=document.documentElement.scrollWidth;b.style.overflowX=p;return w})(document.body) > innerWidth + 1 }; });
      ok(!!k && k.hs >= 60 && k.card && !k.airliner && !k.wide, `${tag}: the Cockpit tab shows the Cessna cockpit, explore opens a card, no sideways scroll ${JSON.stringify(k)}`);
      const mode = (m) => pg.evaluate((m) => new Promise((o) => { CK7.m.setMode(m); setTimeout(() => { const sr = document.querySelector('#tp .ck7host').shadowRoot, s = sr.querySelector('#ckMode slot[name="lock"]'), l = document.getElementById('ck7Lock');
        o({ lock: s && s.assignedElements().includes(l) ? l.textContent.replace(/\s+/g, ' ') : '', btn: !!l.querySelector('button,a,[data-acplans],[data-acopen]'), box: sr.querySelector('#ckMode').innerText.replace(/\s+/g, ' '), wide: (b=>{const p=b.style.overflowX;b.style.overflowX="visible";const w=document.documentElement.scrollWidth;b.style.overflowX=p;return w})(document.body) > innerWidth + 1 }); }, 300); }), m);
      // the box says where the section is, with no button to this copy's own plans dialog (its monthly price lists the cockpit as free)
      for (const m of ['quiz', 'check']) { const x = await mode(m); ok(/على موقع بيرجس/.test(x.lock) && /سيسنا 172/.test(x.lock) && !x.btn && !/\$|شهر/.test(x.lock) && !x.wide, `${tag}: ${m} is locked for a visitor, «على موقع بيرجس», no plans button and no price ${JSON.stringify(x.lock.slice(0, 90))}`); }
      await pg.evaluate('ACCT.user={...ACCT.user,active:true,admin:true,owner:true}; acRefresh()'); await pg.waitForTimeout(300);
      const oc = await mode('check'), oq = await mode('quiz');
      ok(!oc.lock && /نصوص هذا الوضع في نسختك الخاصة/.test(oc.box) && !/للمشتركين/.test(oc.box) && !oq.lock && /أين:/.test(oq.box), `${tag}: the owner opens the modes; the checklist says its texts are in his private copy, not «for subscribers» ${JSON.stringify(oc.box.slice(0, 60))}`);
      // the owner's part card in this copy: the full card is in his private copy (the visitor's «على موقع بيرجس» is checked above)
      await pg.evaluate('setTab("parts"); select("c7_propeller")'); await pg.waitForTimeout(500);
      const od = await pg.evaluate('document.getElementById("c7Det").innerText');
      ok(/أنت صاحب هذا الرابط/.test(od) && /نسختك الخاصة الكاملة/.test(od) && !/للمشتركين/.test(od), `${tag}: the owner's propeller card says the full card is in his private copy ${JSON.stringify(od.slice(0, 70))}`);
      await pg.evaluate('ACCT.user={...ACCT.user,active:false,admin:false,owner:false}; acRefresh(); setTab("parts")'); await pg.waitForTimeout(300);
      ok(await pg.evaluate('!document.querySelector(".ck7host")&&CK7.m===null'), `${tag}: leaving the Cockpit tab removes the cockpit`);
      await pick(pg, 'a380');
      ok(await pg.evaluate('S.ac==="a380"&&GL.dbg().key==="a380"&&GLOK&&!Object.keys(PARTS).filter(partVisible).some(k=>k.startsWith("c7_"))'), `${tag}: the A380 comes back, with no Cessna part`);
    } catch (e) { ok(false, `${tag}: ${String(e).slice(0, 300)}`); }
    await done(S, tag);
  }
  // the Cessna lessons (186l) in this copy: two books after the 14 library books, TITLES ONLY for everyone, the owner too (the text is
  // on the Birjis website); the library keeps its first 25 free lessons and its Home numbers
  { const S = await open(360), pg = S.pg;
    try {
      const lessons = () => pg.evaluate(() => { const lib = Object.keys(LESSONS).filter((b) => !LBOOK[b].ac), free = [];
        lib.forEach((b) => LESSONS[b].forEach((l, i) => { if (!acLocked('lesson', b, i)) free.push(b + ':' + i); }));
        return { keys: Object.keys(LESSONS).join(), free, c7open: ['c7e', 'c7p'].reduce((a, b) => a + LESSONS[b].filter((l, i) => !acLocked('lesson', b, i)).length, 0), st: c7State('lesson', 'E001'),
          tiles: ['درس', 'كتاباً'].map((w) => [...document.querySelectorAll('[data-uicnt]')].filter((x) => x.nextElementSibling && x.nextElementSibling.textContent.trim() === w).map((x) => x.dataset.uicnt).join()) }; });
      let L = await lessons();
      ok(L.keys === 'itf,foa,rds,mof,str,fsc,aaf,ast,sse,tof,asy,prf,nav,mnt,c7e,c7p' && L.free.length === 25 && L.free[24] === 'foa:5' && L.c7open === 0 && L.st === 'absent' && L.tiles.join('|') === '274|14',
        `lessons: the Cessna books after the 14; a visitor has the library's first 25 lessons (to foa:5), no Cessna lesson text, Home 274 / 14 ${JSON.stringify([L.free.length, L.free[24], L.c7open, L.st, L.tiles])}`);
      // lesson of the day, the daily plan and the journey never land on a Cessna lesson (titles only here) and keep the library's picks
      const lod = await pg.evaluate(LOD_PROBE);
      ok(!lod.bad.length && lod.same === 730 && !lod.c7.length && !lod.planBad.length && !lod.planC7.length && lod.dash === 0, `lessons: lesson of the day (730 days), the daily plan and the journey offer no Cessna lesson in this copy and keep the library's picks ${JSON.stringify(lod).slice(0, 300)}`);
      const art = (b, i) => pg.evaluate(([b, i]) => { lrnOpen(b, i, false); const a = document.querySelector('#lArt'), l = a.querySelector('.acLock');
        return { h: (a.querySelector('h3') || {}).textContent, en: (a.querySelector('.len') || {}).textContent, want: [LESSONS[b][i].ar, LESSONS[b][i].en], mod: (a.querySelector('.c7lmeta') || {}).textContent || '',
          lock: l ? l.textContent.replace(/\s+/g, ' ') : '', btn: !!(l && l.querySelector('a,button')), body: !!a.querySelector('.c7l,.lquiz,.objectives,canvas'), n: a.innerText.length }; }, [b, i]);
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(500);
      for (const who of ['visitor', 'owner']) {
        if (who === 'owner') { await pg.evaluate('ACCT.user={...ACCT.user,active:true,admin:true,owner:true}; acRefresh()'); await pg.waitForTimeout(300); }
        for (const [b, i] of [['c7e', 0], ['c7p', 47]]) { const a = await art(b, i);
          ok(a.h === a.want[0] && a.en === a.want[1] && /الوحدة/.test(a.mod) && /على موقع بيرجس/.test(a.lock) && /سيسنا 172/.test(a.lock) && !a.btn && !a.body && a.n < 400,
            `lessons ${who}: ${b}:${i} shows its title, English title and module, and says the lesson is on the Birjis website, with no body and no button ${JSON.stringify([a.h, a.lock.slice(0, 60), a.n])}`);
          // a visitor: E001 is free on the website (the first lesson of its module), its box says so; P048 is for the section's
          // subscribers. The link's owner is told the text is in his private full copy, never «للمشتركين» (the owner's complaint)
          if (who === 'owner') ok(/نسختك الخاصة الكاملة/.test(a.lock) && /أنت صاحب هذا الرابط/.test(a.lock) && !/للمشتركين/.test(a.lock), `lessons owner: ${b}:${i} says its text is in the owner's private full copy, not «for subscribers»: ${a.lock.slice(0, 90)}`);
          else ok(i === 0 ? /مجاني/.test(a.lock) && !/للمشتركين/.test(a.lock) : /للمشتركين/.test(a.lock) && !/مجاني/.test(a.lock), `lessons ${who}: ${b}:${i} ${i === 0 ? 'is free on the website' : 'is for subscribers'}: ${a.lock.slice(0, 80)}`); }
      }
      L = await lessons(); ok(L.free.length === 274 && L.c7open === 0, `lessons owner: the whole library opens, the Cessna lessons stay titles only (${L.free.length}, ${L.c7open})`);
      await pg.evaluate('ACCT.user={...ACCT.user,active:false,admin:false,owner:false}; acRefresh()');
      // the last lesson opened was a Cessna lesson (titles only here): Home's «continue» card offers a library lesson, not that title
      const last = await pg.evaluate(() => { lrnOpen('c7p', 47, false); const u = uiLastLesson(); return { a: JSON.parse(localStorage.getItem('atlas-lrn') || 'null'), u, lib: !!(u && LESSONS[u.b] && LESSONS[u.b][u.i] && !LBOOK[u.b].ac) }; });
      await pg.evaluate('setTab("home")'); await pg.waitForTimeout(600);
      last.card = await pg.evaluate(() => [...document.querySelectorAll('[data-uih^="lesson:"]')].filter((x) => x.offsetParent).map((x) => x.dataset.uih));
      ok(last.a && last.a.b === 'c7p' && last.u && !/^c7/.test(last.u.b) && last.lib && last.u.cont && last.card.includes(`lesson:${last.u.b}:${last.u.i}`) && !last.card.some((k) => /^lesson:c7/.test(k)),
        `lessons: after a Cessna lesson (titles only), Home's «continue» offers the library lesson ${JSON.stringify(last)}`);
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(300);
    } catch (e) { ok(false, `lessons: ${String(e).slice(0, 300)}`); }
    await done(S, 'lessons'); }
  // English: the button, the card and its note in English
  { const S = await open(1280, { en: true }), pg = S.pg;
    try {
      ok(await pg.evaluate('document.querySelector(\'.top .seg [data-ac="c172"]\').innerText.replace(/\\s+/g," ").trim()') === 'Cessna 172', 'English: the button says Cessna 172');
      await pg.evaluate('setTab("parts")'); await pick(pg, 'c172'); await pg.evaluate('select("c7_propeller")'); await pg.waitForTimeout(900);
      const c = await pg.evaluate('({t:document.getElementById("cTitle").textContent, en:document.getElementById("cEn").textContent, det:document.getElementById("c7Det").innerText})');
      ok(c.t === PROP.name_en && c.en === PROP.name_en && /full card is on the Birjis website/.test(c.det) && !/[ء-ي]/.test(c.det), 'English card: ' + JSON.stringify(c).slice(0, 160));
      await pg.screenshot({ path: `${OUT}/c172-en.png` });
      // the Cessna cockpit in English (embed.js lang "en"): its own words in English, left to right, the lock and the footer in English, no
      // «Arabic only» line while nothing Arabic is on screen; the fuel selector's card shows its English name and description (without its
      // desc_en: its Arabic, marked, and the line once). The hotspots are content/c172/cockpit.json, in the app as 186i.
      await pg.evaluate('setTab("ckpt")'); await pg.waitForTimeout(700); await pg.evaluate('CK7.m.setMode("quiz")'); await pg.waitForTimeout(300);
      const e = await pg.evaluate(() => { const r = CK7.m.root, cl = r.cloneNode(true); cl.querySelectorAll('#ckCard').forEach((x) => x.remove());
        return { n: document.querySelectorAll('#ck7Ar').length, lock: (document.querySelector('#ck7Lock .acLock') || {}).textContent || '', foot: (document.querySelector('#tp .ck7foot') || {}).textContent || '',
          lang: r.getAttribute('lang'), dir: r.getAttribute('dir'), ar: (cl.textContent.match(/\S*[\u0600-\u06FF]\S*/g) || []).slice(0, 5), tabs: [...r.querySelectorAll('[data-m]')].map((b) => b.textContent).join('|'),
          aria: (r.querySelector('.hs[data-id="fuel_selector"]') || {}).getAttribute?.('aria-label') || '' }; });
      ok(!e.n && e.lang === 'en' && e.dir === 'ltr' && !e.ar.length && e.tabs === 'Explore|Where is it?|Checklist|Simulation|Failures' && !/[\u0600-\u06FF]/.test(e.aria) && /for subscribers/.test(e.lock) && /Birjis website/.test(e.lock) && /trademarks of Garmin/.test(e.foot),
        'English cockpit: its words in English, left to right, no «Arabic only» line, the lock and the footer in English ' + JSON.stringify(e).slice(0, 300));
      await pg.evaluate('CK7.m.setMode("explore"); CK7.m.highlight("fuel_selector")'); await pg.waitForTimeout(300);
      const FS_EN = !!((JSON.parse(fs.readFileSync(ROOT + '/content/c172/cockpit.json', 'utf8')).hotspots.find((h) => h.id === 'fuel_selector') || {}).desc_en || '').trim();
      const cc = await pg.evaluate(() => { const c = CK7.m.root.querySelector('#ckCard'), d = c.querySelector('h3 + p'); return { n: document.querySelectorAll('#ck7Ar').length, note: (document.getElementById('ck7Ar') || {}).textContent || '', h: (c.querySelector('h3') || {}).textContent, ar: !!d && d.getAttribute('lang') === 'ar' && d.getAttribute('dir') === 'rtl',
        endesc: !!d && !d.hasAttribute('lang') && d.textContent.trim().length > 10 && !/[\u0600-\u06FF]/.test(d.textContent), en: CK7.m.root.ownerDocument && !!(typeof C7D !== 'undefined' && C7D.hotspots_en) && C7D.hotspots_en.fuel_selector }; });
      ok(cc.h === cc.en && (FS_EN ? !cc.n && cc.endesc : cc.n === 1 && /Arabic only for now/.test(cc.note) && cc.ar), `English cockpit card: the English name, ${FS_EN ? 'its English description, no «Arabic only» line' : 'without its English the Arabic description marked, the line once'} ` + JSON.stringify(cc));
      // the Lessons tab in English: a Cessna book counts «100 lessons» (plural), as the library books count theirs
      await pg.evaluate('setTab("learn")'); await pg.waitForTimeout(700);
      const bc = await pg.evaluate(() => ['c7e', 'c7p', 'asy'].map((b) => (document.querySelector(`.lbk[data-book="${b}"] em`) || {}).textContent || ''));
      ok(bc[0] === '100 lessons' && bc[1] === '100 lessons' && /^\d+ lessons$/.test(bc[2]), 'English: the Cessna books count «100 lessons» ' + JSON.stringify(bc));
      await pg.evaluate('ilSetLang("ar")'); await pg.waitForTimeout(400); ok(await pg.evaluate('!document.getElementById("ck7Ar")'), 'back in Arabic: the note is gone');
    } catch (e) { ok(false, `en: ${String(e).slice(0, 300)}`); }
    await done(S, 'en'); }
  // no 3D (three.js blocked): the 172 button still picks the Cessna, and its 2D drawing is there
  { const S = await open(400, { allowNet: true, setup: pg => pg.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', r => r.abort('failed')) }), pg = S.pg;
    try {
      await pg.evaluate('(document.getElementById("glFailOk")||{click(){}}).click(); setTab("parts")'); await pg.waitForTimeout(300);
      await pick(pg, 'c172');
      const f = await pg.evaluate('({gl:GLOK, ac:S.ac, n:document.querySelectorAll("#flat .hs[data-id^=\\"c7_\\"]").length, other:document.querySelectorAll("#flat .hs:not([data-id^=\\"c7_\\"])").length, hud:document.getElementById("hud").textContent})');
      ok(!f.gl && f.ac === 'c172' && f.n > 20 && !f.other && /CESSNA 172/.test(f.hud), 'no three.js: the Cessna is picked and its 2D drawing shows ' + JSON.stringify(f));
    } catch (e) { ok(false, `no3d: ${String(e).slice(0, 300)}`); }
    await done(S, 'no3d'); }
  await b.close(); srv.close();
  console.log(fails.length ? `C172 FAILED: ${fails.length} of ${n}` : `C172 OK: ${n} checks`); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
