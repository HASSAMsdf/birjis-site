// v2 browser test: the Cessna viewer (pick a part with a real click, toolbar modes, systems, views, environments, tours, engine lab,
// WebGL failure fallback) and the cockpit (both panels, hotspot semantics, explore card, quiz scoring, checklist, simulation, failures,
// lesson highlight). Serves dist/site with a section-1 subscriber. usage: node tests/v2_ui_test.js
const CNT = require('./lib/counts.cjs');
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const SITE = path.join(path.dirname(__dirname), 'dist/site');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const ME = { user: { email: 't@example.com', ent: { 1: { live: true, expires_at: '2027-12-01T00:00:00Z' } } }, config: {} };
// GET /api/cockpit/1 is mocked with the paid texts of the cockpit modes as the content function serves them (the server side is in test:security)
const CKM = JSON.parse(fs.readFileSync(path.join(path.dirname(__dirname), 'content/c172/cockpit-modes.json'), 'utf8')); delete CKM.note; delete CKM.sources;
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(SITE, p); if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o)); const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const fails = [], oks = []; const ok = (c, m) => (c ? oks : fails).push(m);
  // o.w (and o.h): a touch screen of that size below 1000 px, a desktop above; o.fontGate: a promise the woff2 fonts wait for (a slow phone)
  // pg._ck counts the requests for /api/cockpit/1; pg._ckSt is its status (o.ckSt, 200 by default) and pg._ckGate a promise it waits for
  const page = async (o = {}) => { const mob = !!o.w && o.w < 1000; const pg = await b.newPage(o.w ? { viewport: { width: o.w, height: o.h || (mob ? 844 : 800) }, isMobile: mob, hasTouch: mob } : { viewport: { width: 1280, height: 860 } }); pg._errs = []; pg.on('pageerror', (e) => pg._errs.push(String(e.stack || e).slice(0, 400)));
    if (o.fontGate) await pg.route('**/*.woff2', async (r) => { await o.fontGate; await r.continue().catch(() => {}); });
    pg._ck = 0; pg._ckSt = o.ckSt || 200; await pg.route('**/api/cockpit/1', async (r) => { pg._ck++; if (pg._ckGate) await pg._ckGate; const st = pg._ckSt;
      await r.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(st === 200 ? { modes: CKM, facts: {} } : { error: st === 401 ? 'signin' : 'subscribers_only', section: 1 }) }).catch(() => {}); });
    pg._me = 0; await pg.route('**/api/auth/me', (r) => { pg._me++; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o.me || ME) }); }); await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' })); if (o.nogl) await pg.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); return pg; };
  // ---- viewer
  let pg = await page(); await pg.goto(U + '/c172/#viewer'); await pg.waitForFunction('window.__v3d', null, { timeout: 60000 }); await pg.waitForTimeout(1200);
  ok((await pg.evaluate('__v3d.nodes().length')) === CNT.PARTS, 'viewer: every part of the catalog is a named node');
  const c = await pg.evaluate(() => { const r = document.querySelector('.vstage canvas').getBoundingClientRect(); return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.52 }; });
  await pg.evaluate('__v3d.view("side")'); await pg.waitForTimeout(1300); await pg.mouse.click(c.x, c.y); await pg.waitForTimeout(500);
  const card = await pg.evaluate('({open:!document.querySelector(".vcard").hidden, h:(document.querySelector(".vcard h3")||{}).textContent||"", label:!!document.querySelector(".vlabel")&&getComputedStyle(document.querySelector(".vlabel")).display!=="none"&&document.querySelector(".vlabel").getBoundingClientRect().width>0})');
  ok(card.open && card.h.length > 1, `viewer: a real click on the model picks a part and opens its card («${card.h}»)`); ok(card.label, 'viewer: Arabic label (CSS2D) shown (away from the card, the label itself is displayed)');
  const links = await pg.evaluate('({card:[...document.querySelectorAll(".vcard a")].map((a)=>a.getAttribute("href")), cockpit:(document.querySelector(".vbar .vlink")||{}).getAttribute?.("href")})');
  ok(/^\/c172\/parts\/[a-z0-9_]+\/$/.test(links.card[0]) && /#askBox$/.test(links.card[1] || '') && links.cockpit === '/#c172-cockpit', 'viewer: on the site the card links the part page and Meyslon, the bar the cockpit ' + JSON.stringify(links));
  for (const a of ['explode', 'xray', 'cut', 'play', 'flow', 'lab']) { const clk = () => pg.evaluate((a) => document.querySelector(`.vbar [data-a="${a}"]`).click(), a); await clk(); await pg.waitForTimeout(500); ok((await pg.getAttribute(`.vbar [data-a="${a}"]`, 'aria-pressed')) === 'true', `viewer: ${a} on`); await clk(); await pg.waitForTimeout(400); }
  ok(await pg.evaluate('!document.querySelector(".vcut").hidden') === false, 'viewer: cutaway slider hidden again');
  await pg.evaluate('document.querySelector(".vbar [data-a=more]").click()'); for (const [s, v] of [['view', 'inside'], ['system', 'fuel'], ['env', 'hangar'], ['env', 'sky'], ['paint', '2'], ['tour', 'fuel']]) { await pg.evaluate(([s, v]) => { const e = document.querySelector(`.vmore [data-s="${s}"]`); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [s, v]); await pg.waitForTimeout(700); }
  ok(await pg.evaluate('!document.querySelector(".vtour").hidden && /رحلة الوقود/.test(document.querySelector(".vtour").textContent)'), 'viewer: guided tour (fuel) runs');
  { const tl = await pg.evaluate('(document.querySelector(".vtour a[href*=\\"/c172/lessons/\\"]")||{getAttribute(){return ""}}).getAttribute("href")');
    const live = fs.existsSync(path.join(SITE, 'c172/lessons/engineer/e074/index.html'));   // a lesson this deploy does not publish has no page: then no link either
    ok(tl === (live ? '/c172/lessons/engineer/e074/' : ''), `viewer: the fuel tour links its lesson at the lowercase path, and only when its page is published (${live}): «${tl}»`); }
  // the arrows as drawn on the RTL page: «التالي» points left (onward in Arabic), «السابق» right (.dir-icon mirrors the English arrow)
  const arrows = await pg.evaluate(() => [...document.querySelectorAll('.vtour [data-t] .dir-icon')].map((e) => { const m = getComputedStyle(e).transform, flip = /^matrix\(-1/.test(m);
    const pt = { '→': 'right', '←': 'left' }[e.textContent.trim()]; return e.closest('[data-t]').dataset.t + ':' + (flip ? { right: 'left', left: 'right' }[pt] : pt); }).join(' '));
  ok(arrows === 'prev:right next:left', 'viewer: tour arrows point the Arabic way (next left, back right): ' + arrows);
  await pg.evaluate('document.querySelector(".vtour [data-t=next]").click()'); await pg.waitForTimeout(600); ok(/2\/5/.test(await pg.textContent('.vtour')), 'viewer: tour step 2/5'); await pg.evaluate('document.querySelector(".vtour [data-t=x]").click()');
  await pg.evaluate('__v3d.tour("engine")'); await pg.waitForTimeout(900); ok(/IO-360/.test(await pg.textContent('.vtour')), 'viewer: engine-lab tour'); await pg.evaluate('__v3d.tour("")');
  ok(await pg.evaluate('document.querySelector(".vmore [data-s=pick]").options.length') === CNT.PARTS + 1, 'viewer: keyboard part picker lists every part');
  ok(await pg.evaluate('document.querySelectorAll("#viewer details .items li").length') === CNT.PARTS, 'viewer: text list of every part');
  pg._errs.forEach((e) => fails.push('viewer: ' + e)); await pg.close();
  // phones, tablets, desktops and landscape phones: every toolbar button (⋯ and fullscreen too) inside the bar, the stage and the screen, at
  // 44 px or more, and no sideways page scroll; the ⋯ panel between the stage's top and the bar, scrolling inside (its first list can be
  // reached) and with no sideways overflow; the part card and every tour step above the bar; no floating part label over the open card (phones,
  // tablets, desktops, landscape), also after turning a landscape phone with a part open to portrait, and the label back after turning again
  for (const ws of ['360', '390', '412', '430', '480', '768', '1024', '1280', '844x390', '915x412']) { const [w, h] = ws.split('x').map(Number), W = h ? `${w}x${h}` : `${w}px`;
    pg = await page({ w, h }); await pg.goto(U + '/c172/#viewer'); await pg.waitForFunction('window.__v3d', null, { timeout: 60000 }); await pg.waitForTimeout(800);
    const m = await pg.evaluate(() => { const bar = document.querySelector('.vbar'), br = bar.getBoundingClientRect(), st = document.querySelector('.v3d').getBoundingClientRect(), e = 0.5;
      const bad = [...bar.children].filter((k) => { const r = k.getBoundingClientRect(); return !(r.left >= br.left - e && r.right <= br.right + e && r.top >= br.top - e && r.bottom <= br.bottom + e && r.left >= Math.max(0, st.left) - e && r.right <= Math.min(innerWidth, st.right) + e && r.top >= -e && r.bottom <= innerHeight + e && r.width >= 44 && r.height >= 44); })
        .map((k) => `${k.title || k.dataset.a} ${Math.round(k.getBoundingClientRect().left)},${Math.round(k.getBoundingClientRect().top)}+${Math.round(k.getBoundingClientRect().width)}x${Math.round(k.getBoundingClientRect().height)}`);
      return { n: bar.children.length, bad, scroll: bar.scrollWidth - bar.clientWidth, bar: [Math.round(br.left), Math.round(br.right)], page: document.documentElement.scrollWidth - innerWidth }; });
    ok(m.n === 10 && !m.bad.length && m.scroll <= 1 && m.page <= 0, `viewer ${W}: all ${m.n} toolbar buttons fit inside the bar ${JSON.stringify(m.bar)} and the screen at 44 px or more, no sideways page scroll (${m.page}) ${m.bad.join(', ')}`);
    await pg.evaluate('document.querySelector(".vbar [data-a=more]").click()'); await pg.waitForTimeout(200);
    const above = (sel) => pg.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(), b = document.querySelector('.vbar').getBoundingClientRect(), s = document.querySelector('.vwrap').getBoundingClientRect(); const e = document.querySelector(sel); return { gap: Math.round(b.top - r.bottom), top: Math.round(r.top - s.top), side: e.scrollWidth - e.clientWidth }; }, sel);
    const mo = await above('.vmore'), first = await pg.evaluate(() => { const p = document.querySelector('.vmore'), s = p.querySelector('select'); p.scrollTop = 0; const q = s.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!hit && (hit === s || s.contains(hit)); });
    ok(mo.gap >= 0 && mo.top >= 0 && mo.side <= 1 && first, `viewer ${W}: the ⋯ panel sits above the bar and inside the stage, its first list reachable (${first}), its lists inside it ${JSON.stringify(mo)}`);
    await pg.evaluate('document.querySelector(".vbar [data-a=more]").click(); __v3d.select("nose_gear_strut")'); await pg.waitForTimeout(300);
    const cd = await above('.vcard'); ok(cd.gap >= 0, `viewer ${W}: the part card sits above the bar ${JSON.stringify(cd)}`);
    const lab = () => pg.evaluate(() => { const v = document.querySelector('.vcard'), c = v.getBoundingClientRect(), shown = [...document.querySelectorAll('.vlabel')].filter((l) => getComputedStyle(l).display !== 'none' && l.getBoundingClientRect().width > 0);
      return { card: !v.hidden, shown: shown.length, over: v.hidden ? 0 : shown.filter((l) => { const r = l.getBoundingClientRect(); return r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; }).length }; });
    for (const id of ['nose_gear_strut', 'propeller']) { await pg.evaluate((id) => __v3d.select(id), id); await pg.waitForTimeout(1100); const l = await lab(); ok(l.card && !l.over, `viewer ${W}: no part label over the open card (${id}) ${JSON.stringify(l)}`); }
    const tr = await pg.evaluate(() => { __v3d.select(null); const out = [], b = document.querySelector('.vbar').getBoundingClientRect(), s = document.querySelector('.vwrap').getBoundingClientRect(), box = document.querySelector('.vtour'); let n = 0;
      for (const t of ['walkaround', 'fuel', 'cables', 'electrical', 'engine']) { __v3d.tour(t);
        for (let i = 0; i < 20 && !box.hidden; i++) { const r = box.getBoundingClientRect(); n++; if (r.bottom > b.top + 0.5 || r.top < s.top - 0.5) out.push(`${t} ${i + 1}: gap ${Math.round(b.top - r.bottom)} top ${Math.round(r.top - s.top)}`);
          const next = box.querySelector('[data-t=next]'); if (/إنهاء/.test(next.textContent)) break; next.click(); }
        __v3d.tour(''); } return { n, out }; });
    ok(tr.n >= 25 && !tr.out.length, `viewer ${W}: every guided-tour step (${tr.n}, five tours) sits inside the stage and above the bar ${tr.out.join('; ')}`);
    if (ws === '844x390') { const turn = async (w, h) => { await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(1200); return lab(); };
      await pg.evaluate('__v3d.select("propeller")'); await pg.waitForTimeout(1100); const l0 = await lab(), l1 = await turn(390, 844), l2 = await turn(844, 390);
      ok(l0.card && l0.shown && !l0.over && l1.card && !l1.over && l2.card && l2.shown && !l2.over, `viewer 844x390 → 390x844 → 844x390 with the propeller open: the label shows beside the card, hides where it would cover it, shows again ${JSON.stringify([l0, l1, l2])}`); }
    pg._errs.forEach((e) => fails.push(`viewer ${W}: ` + e)); await pg.close(); }
  // anchors under the sticky header (360, 390, 412, 480 px phones and a 1280 px desktop): the hub's lesson buttons land with the first module
  // below the header, «شغّل المجسّم» puts the stage below it, a #parts= deep link puts the stage 8 px below it even when the Arabic font
  // arrives late (held here until the viewer has scrolled) and swaps in during the smooth scroll (at 360 px the text above the stage gets
  // 58 px shorter), and the part's floating label never shows through the card
  for (const w of [360, 390, 412, 480, 1280]) { const below = (p, sel) => p.evaluate((sel) => { const h = document.querySelector('.top').getBoundingClientRect().bottom, r = document.querySelector(sel).getBoundingClientRect(); return { header: Math.round(h), top: Math.round(r.top), y: Math.round(scrollY), end: scrollY >= document.documentElement.scrollHeight - innerHeight - 1 }; }, sel);
    const press = (p, sel) => (w < 1000 ? p.tap(sel) : p.click(sel));
    for (const [t, btn] of [['engineer', `دروس المهندس (${CNT.ENG})`], ['pilot', `دروس الطيار (${CNT.PIL})`]]) {
      pg = await page({ w }); await pg.goto(U + '/c172/'); await pg.waitForTimeout(800);
      await Promise.all([pg.waitForURL((u) => u.pathname === '/c172/lessons/', { timeout: 15000 }), press(pg, `.hero a[href="/c172/lessons/#${t}"]`)]); await pg.waitForTimeout(1200);
      const a = await below(pg, `#${t} summary`); ok(a.y > 0 && a.top >= a.header, `anchors ${w}px: «${btn}» puts the first module below the header ${JSON.stringify(a)}`);
      pg._errs.forEach((e) => fails.push(`anchors ${w}px ${t}: ` + e)); await pg.close(); }
    pg = await page({ w }); await pg.goto(U + '/c172/'); await pg.waitForTimeout(800); await press(pg, '.hero a[href="#viewer"]'); await pg.waitForFunction('window.__v3d', null, { timeout: 60000 }); await pg.waitForTimeout(1000);
    const v = await below(pg, '.v3d'); ok(v.y > 0 && v.top >= v.header, `anchors ${w}px: «شغّل المجسّم ثلاثي الأبعاد» puts the stage below the header ${JSON.stringify(v)}`); pg._errs.forEach((e) => fails.push(`anchors ${w}px viewer: ` + e)); await pg.close();
    let fonts; const gate = new Promise((x) => (fonts = x)); pg = await page({ w, fontGate: gate });
    await pg.goto(U + '/c172/#parts=nose_gear_strut', { waitUntil: 'domcontentloaded' }); await pg.waitForFunction('window.__v3d', null, { timeout: 60000 }); fonts(); await pg.evaluate('document.fonts.ready'); await pg.waitForTimeout(1200);
    const d = await below(pg, '.v3d'), lab = await pg.evaluate(() => { const c = document.querySelector('.vcard').getBoundingClientRect(), shown = [...document.querySelectorAll('.vlabel')].filter((l) => getComputedStyle(l).display !== 'none' && l.getBoundingClientRect().width > 0);
      return { card: !document.querySelector('.vcard').hidden, over: shown.filter((l) => { const r = l.getBoundingClientRect(); return r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; }).length }; });
    ok(d.y > 0 && d.top >= d.header && (Math.abs(d.top - d.header - 8) <= 2 || d.end), `anchors ${w}px: #parts=nose_gear_strut (fonts late) puts the stage 8 px below the header ${JSON.stringify(d)}`);
    ok(lab.card && !lab.over, `anchors ${w}px: with the part card open no part label overlaps it ${JSON.stringify(lab)}`); pg._errs.forEach((e) => fails.push(`anchors ${w}px deep link: ` + e)); await pg.close(); }
  // an empty search field (dir=auto) keeps its Arabic placeholder on the right (site/v2/base.css :dir(rtl)>input[dir=auto]:placeholder-shown); Latin typed reads ltr
  pg = await page(); await pg.goto(U + '/c172/parts/'); await pg.waitForSelector('#q');
  { const dir = () => pg.$eval('#q', (e) => getComputedStyle(e).direction); const d0 = await dir(); await pg.fill('#q', 'abc'); const d1 = await dir(); await pg.fill('#q', ''); const d2 = await dir();
    ok(d0 === 'rtl' && d1 === 'ltr' && d2 === 'rtl', `parts search: empty reads rtl, Latin typed ltr, cleared rtl again (${d0}, ${d1}, ${d2})`); }
  pg._errs.forEach((e) => fails.push('parts search: ' + e)); await pg.close();
  // deep links: ?parts= (lessons on the site) and the same in the hash (#parts=, the review copy), also a new hash on the open page
  pg = await page(); await pg.goto(U + '/c172/?parts=propeller,spinner#viewer'); await pg.waitForFunction('window.__v3d', null, { timeout: 60000 }); await pg.waitForTimeout(800);
  const nameOf = (id) => pg.evaluate((id) => JSON.parse(document.querySelector('#v3d').dataset.parts).find((p) => p[0] === id)[1], id), h3 = () => pg.evaluate('document.querySelector(".vcard").hidden?"":document.querySelector(".vcard h3").textContent');
  ok((await h3()) === (await nameOf('propeller')), 'viewer: ?parts=propeller,spinner opens the propeller card');
  await pg.evaluate('location.hash="parts=spinner"'); await pg.waitForTimeout(800); ok((await h3()) === (await nameOf('spinner')), 'viewer: a new #parts=spinner on the open page selects the spinner');
  pg._errs.forEach((e) => fails.push('deep link: ' + e)); await pg.close();
  pg = await page(); await pg.goto(U + '/c172/#parts=spinner&mode=xray'); await pg.waitForFunction('window.__v3d', null, { timeout: 60000 }); await pg.waitForTimeout(800);
  ok((await h3()) === (await nameOf('spinner')) && (await pg.getAttribute('.vbar [data-a="xray"]', 'aria-pressed')) === 'true', 'viewer: #parts=spinner&mode=xray in the hash starts the viewer, selects the part and turns X-ray on');
  pg._errs.forEach((e) => fails.push('hash deep link: ' + e)); await pg.close();
  // the hub links the app with the Cessna picked: the Cessna 172 is the fourth aircraft of the app (186e reads ?ac=c172)
  pg = await page(); await pg.goto(U + '/c172/'); await pg.waitForTimeout(500);
  const toApp = await pg.evaluate('[...document.querySelectorAll(".hero .toolbar a")].filter((a)=>a.getAttribute("href")==="/?ac=c172").map((a)=>a.textContent.trim())');
  ok(JSON.stringify(toApp) === '["افتح في التطبيق"]', `hub: «افتح في التطبيق» links the app with the Cessna picked (/?ac=c172) ${JSON.stringify(toApp)}`);
  pg._errs.forEach((e) => fails.push('hub app link: ' + e)); await pg.close();
  pg = await page({ nogl: true }); await pg.goto(U + '/c172/#viewer'); await pg.waitForTimeout(2500);
  ok(/تعذّر تشغيل العرض/.test(await pg.textContent('#v3d')) && (await pg.evaluate('document.querySelectorAll("#viewer details .items li").length')) === CNT.PARTS, 'viewer: without WebGL a message, retry and the text list'); await pg.close();
  // ---- the drawn cockpit: its page goes to the 3D cockpit in the app, and stays behind ?flat=1 (tests/cockpit_shell_test.js has the way in)
  pg = await page(); await pg.goto(U + '/c172/cockpit/?flat=1&hl=fuel_selector'); await pg.waitForFunction('window.__ck', null, { timeout: 20000 }); await pg.waitForTimeout(500);
  const sem = await pg.evaluate(() => { const h = [...document.querySelectorAll('.hs')]; return { n: h.length, ok: h.every((x) => x.getAttribute('role') === 'button' && x.getAttribute('tabindex') === '0' && x.getAttribute('aria-label')), ltr: document.querySelector('.ck-svgwrap').getAttribute('dir'), hl: !!document.querySelector('.hs.hl[data-id="fuel_selector"]'), card: !document.getElementById('ckCard').hidden }; });
  ok(sem.n >= 60 && sem.ok, `cockpit: ${sem.n} hotspots with role=button, tabindex=0, aria-label`); ok(sem.ltr === 'ltr', 'cockpit: panel never mirrored (dir=ltr)'); ok(sem.hl && sem.card, 'cockpit: a lesson link highlights its hotspot and opens its card');
  await pg.evaluate('__ck.setMode("quiz")'); let right = 0; for (let i = 0; i < 10; i++) { const want = await pg.evaluate('(document.querySelector("#ckMode h3")||{}).textContent||""'); const id = await pg.evaluate((w) => { const n = w.replace(/^أين: |؟$/g, ''); return [...document.querySelectorAll('.hs')].find((h) => h.getAttribute('aria-label').startsWith(n + ' ('))?.dataset.id; }, want);
    if (!id) break; await pg.evaluate((x) => document.querySelector(`.hs[data-id="${x}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), id); right++; await pg.waitForTimeout(800); }
  ok(/النتيجة: 10 من 10/.test(await pg.textContent('#ckMode')), `cockpit: «where is it?» quiz scores (${right} answered)`);
  // a display drawn as one frame takes a tap on a device inside it: asked for the PFD, a tap on its attitude display is right; asked
  // for the attitude display, a tap on the PFD is not (with Math.random held for the shuffle, the questions follow the panel's order)
  await pg.evaluate('(()=>{ const r=Math.random; Math.random=()=>0.5; __ck.setMode("quiz"); Math.random=r; })()'); const fr = {};
  for (let i = 0; i < 10; i++) { const want = await pg.evaluate('(document.querySelector("#ckMode h3")||{}).textContent||""'); const id = await pg.evaluate((w) => { const n = w.replace(/^أين: |؟$/g, ''); return [...document.querySelectorAll('.hs')].find((h) => h.getAttribute('aria-label').startsWith(n + ' ('))?.dataset.id; }, want);
    if (!id) break; const tapId = { pfd: 'attitude', attitude: 'pfd' }[id] || id; await pg.evaluate((x) => document.querySelector(`.hs[data-id="${x}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), tapId);
    const fb = await pg.textContent('#qzFb'); if (tapId !== id) fr[id] = fb; await pg.waitForTimeout(/صحيح/.test(fb) ? 800 : 1900); }
  ok(/صحيح/.test(fr.pfd || '') && /ليس هذا/.test(fr.attitude || ''), `cockpit quiz: the attitude display counts for the PFD, the PFD does not count for the attitude display ${JSON.stringify(fr)}`);
  await pg.evaluate('__ck.setMode("check")'); ok(/POH/.test(await pg.textContent('#ckMode')) && (await pg.evaluate('document.querySelectorAll(".hs.step").length')) >= 0, 'cockpit: checklist with the POH warning'); await pg.evaluate(() => document.querySelector('#ckNext').click()); await pg.evaluate(() => document.querySelector('#ckNext').click()); ok(await pg.evaluate('!!document.querySelector(".hs.step")'), 'cockpit: checklist highlights the step');
  await pg.evaluate('__ck.setMode("sim"); __ck.S.roll=15; __ck.S.ias=90; __ck.S.vs=1000'); await pg.waitForTimeout(1500); const sim = await pg.textContent('#simOut'); ok(/معدل الانعطاف/.test(sim), 'cockpit: simulation readout'); const vs1 = await pg.evaluate('__ck.S.vsShown'); ok(vs1 > 100 && vs1 < 900, `cockpit: VSI lags (shows ${Math.round(vs1)} of 1000 after 1.5 s)`);
  await pg.evaluate('__ck.setMode("fail")'); await pg.evaluate(() => document.querySelector('[data-f="alt_static"]').click()); ok(/أعلى قليلاً/.test(await pg.textContent('#failOut')), 'cockpit: alternate static demo'); await pg.evaluate(() => document.querySelector('[data-f="backup"]').click()); ok(/الوضع الاحتياطي/.test(await pg.textContent('#failOut')), 'cockpit: DISPLAY BACKUP demo');
  await pg.evaluate(() => document.querySelector('[data-p="classic"]').click()); await pg.waitForTimeout(400); await pg.evaluate('__ck.setMode("fail")'); await pg.evaluate(() => document.querySelector('[data-f="vac"]').click()); ok(/الفاكيوم/.test(await pg.textContent('#failOut')), 'cockpit: classic panel and vacuum failure');
  ok(pg._ck === 1, `cockpit: the texts of check, sim and fail came from GET /api/cockpit/1, asked once for the whole visit (${pg._ck} requests)`);
  // the dials draw verified facts only, never a typed number (embed.js num/span): the suction band runs exactly over vac.normal; the
  // tach and the EIS RPM dial show the redline mark and no green arc (no fact gives the arc's low end)
  { const FD = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(path.dirname(__dirname), 'content/facts/c172s.json'), 'utf8')).map((x) => [x.key, x]));
    const vn = String(FD['vac.normal'].value).split('–').map(Number), A = (v) => -130 + v / 10 * 260, P = (d) => { const a = (d - 90) * Math.PI / 180; return [100 + 38 * Math.cos(a), 420 + 38 * Math.sin(a)]; };
    await pg.evaluate(() => document.querySelector('[data-p="classic"]').click()); await pg.waitForTimeout(300);
    const cl = await pg.evaluate(() => ({ vac: [...document.querySelectorAll('.hs[data-id="ammeter_vacuum"] path[stroke="#2fa86a"]')].map((e) => e.getAttribute('d')),
      tachG: document.querySelectorAll('.hs[data-id="tach"] path[stroke="#2fa86a"]').length, tachR: document.querySelectorAll('.hs[data-id="tach"] line[stroke="#e0453a"]').length }));
    const m = /^M([\d.-]+) ([\d.-]+) A[\d.]+ [\d.]+ 0 [01] 1 ([\d.-]+) ([\d.-]+)$/.exec(cl.vac[0] || ''), near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5;
    const vacOk = FD['vac.normal'].status === 'verified' && cl.vac.length === 1 && !!m && near([+m[1], +m[2]], P(A(vn[0]))) && near([+m[3], +m[4]], P(A(vn[1])));
    await pg.evaluate(() => document.querySelector('[data-p="nxi"]').click()); await pg.waitForTimeout(300);
    const nx = await pg.evaluate(() => ({ g: document.querySelectorAll('.hs[data-id="eis_strip"] path[stroke="#2fa86a"]').length, r: document.querySelectorAll('.hs[data-id="eis_strip"] line[stroke="#e0453a"]').length }));
    ok(vacOk && cl.tachG === 0 && cl.tachR === 1 && nx.g === 0 && nx.r === 1, `cockpit dials: the suction band is vac.normal (${vn.join('–')}) end to end; the tach and the EIS RPM dial show the redline mark and no green arc ${JSON.stringify({ cl, nx })}`); }
  // every card on both panels and both NXi variants: a {{fact:key}} is its value only when the fact is verified (content/facts + facts.d),
  // a fact under review is «قيد التحقق» with no number, and no card shows «؟» (an unknown key); ignition_switch's year is in facts.d
  { const FX = {}; for (const f of [path.join(path.dirname(__dirname), 'content/facts/c172s.json'), ...fs.readdirSync(path.join(path.dirname(__dirname), 'content/facts.d')).map((x) => path.join(path.dirname(__dirname), 'content/facts.d', x))]) for (const x of JSON.parse(fs.readFileSync(f, 'utf8'))) if (!FX[x.key]) FX[x.key] = x;
    const HSD = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(path.dirname(__dirname), 'content/c172/cockpit.json'), 'utf8')).hotspots.map((h) => [h.id, h]));
    const seen = new Set(), bad = []; let nr = 0;
    // the value of every fact that is not verified (each part of it with a digit and 3+ characters: "GDU 1050", "406"): never anywhere
    // in a card, its «قيد التحقق:» chip included (AMENDMENTS B1; scripts/validate-content.mjs checks the claims the same way)
    // (a part that a verified fact also has, 121.5 in elt.freqs_im, is not a leak)
    const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), valParts = (f) => String(f.value).split(/\s*\/\s*|\s*–\s*/).map((x) => x.trim()).filter((x) => x.length >= 3 && /\d/.test(x));
    const VERPARTS = new Set(Object.values(FX).filter((f) => f.status === 'verified').flatMap(valParts));
    const NVRE = Object.values(FX).filter((f) => f.status !== 'verified').map((f) => [f.key, valParts(f).filter((x) => !VERPARTS.has(x))])
      .filter(([, q]) => q.length).map(([k, q]) => [k, new RegExp(q.map((x) => `(?<![\\w.])${reEsc(x)}(?![\\w.])`).join('|'))]);
    for (const [p, v] of [['nxi', '2023+'], ['nxi', '2017-2022'], ['classic', '']]) {
      await pg.evaluate(([p, v]) => { document.querySelector(`[data-p="${p}"]`).click(); if (v) { const s = document.querySelector('#ckVar'); s.value = v; s.dispatchEvent(new Event('change')); } }, [p, v]); await pg.waitForTimeout(300);
      for (const id of await pg.evaluate('__ck.spots()')) { seen.add(id); const c = await pg.evaluate((id) => { __ck.highlight(id); const b = document.getElementById('ckCard'); return { t: b.textContent, facts: [...b.querySelectorAll('.fact')].map((e) => e.textContent), nr: [...b.querySelectorAll('.nr')].map((e) => e.dataset.k) }; }, id);
        const keys = [...(HSD[id].desc_ar.matchAll(/\{\{fact:([a-z0-9_.]+)\}\}/g))].map((m) => m[1]), ver = keys.filter((k) => FX[k] && FX[k].status === 'verified'), un = keys.filter((k) => FX[k] && FX[k].status !== 'verified');
        const shownNr = un.filter((k) => c.facts.some((t) => t.includes(String(FX[k].value)))).concat(NVRE.filter(([, re]) => re.test(c.t)).map(([k]) => k)); nr += c.nr.length;
        if (/؟/.test(c.t) || c.facts.length !== ver.length || JSON.stringify(c.nr) !== JSON.stringify(un) || shownNr.length) bad.push(`${p}${v} ${id}: ${c.facts.length}/${ver.length} facts, nr ${JSON.stringify(c.nr)} want ${JSON.stringify(un)}${/؟/.test(c.t) ? ' «؟»' : ''}${shownNr.length ? ' shows ' + shownNr : ''}`); } }
    await pg.evaluate('__ck.highlight("")');
    ok(!bad.length && seen.size >= 80 && nr >= 2 && seen.has('ignition_switch') && NVRE.length > 5, `cockpit: no card shows «؟»; verified facts show their value, facts under review «قيد التحقق» with no number, and no card text (chip included) holds the value of a fact under review (${seen.size} hotspots, ${nr} under review) ${bad.slice(0, 4).join(' | ')}`); }
  // the loop (site/v2/cockpit/embed.js): it draws only while the page is visible, stops for good on unmount() (which empties the cockpit)
  // and when the cockpit leaves the document without one (the app's tab switch); __ck.S.t is the loop's clock
  const tick = async () => { const a = await pg.evaluate('__ck.S.t'); await pg.waitForTimeout(400); return (await pg.evaluate('__ck.S.t')) - a; };
  const hide = (h) => pg.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, h);
  const runs = await tick(); await hide(true); await pg.waitForTimeout(100); const hid = await tick(); await hide(false); const back = await tick();
  ok(runs > 0.1 && hid === 0 && back > 0.1, `cockpit: the loop runs (${runs.toFixed(2)} s), stands still while the page is hidden (${hid}), runs again when it shows (${back.toFixed(2)} s)`);
  await pg.evaluate('__ck.unmount()'); const gone = await tick(), empty = await pg.evaluate('document.getElementById("cockpit").children.length');
  ok(gone === 0 && empty === 0, `cockpit: after unmount() the loop is stopped (${gone}) and #cockpit is empty (${empty} children)`);
  pg._errs.forEach((e) => fails.push('cockpit: ' + e)); await pg.close();
  pg = await page(); await pg.goto(U + '/c172/cockpit/?flat=1'); await pg.waitForFunction('window.__ck', null, { timeout: 20000 }); await pg.waitForTimeout(300);
  const live = await tick(); await pg.evaluate('document.getElementById("cockpit").remove()'); await pg.waitForTimeout(100); const off = await tick();
  ok(live > 0.1 && off === 0, `cockpit: taken out of the page without unmount(), the loop stops by itself (${live.toFixed(2)} s, then ${off})`);
  pg._errs.forEach((e) => fails.push('cockpit loop: ' + e)); await pg.close();
  // blocked storage (a Claude artifact, a private window): the cockpit still starts, and a variant change does not throw
  pg = await page(); await pg.addInitScript(() => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new Error('storage blocked'); } }); });
  await pg.goto(U + '/c172/cockpit/?flat=1'); await pg.waitForFunction('window.__ck', null, { timeout: 20000 }); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const s = document.querySelector('#ckVar'); s.value = '2017-2022'; s.dispatchEvent(new Event('change')); }); await pg.waitForTimeout(200);
  const sb = await pg.evaluate('({n:__ck.spots().length, std:__ck.spots().includes("standby_2017_2022"), blocked:(()=>{try{localStorage;return false}catch(e){return true}})()})');
  ok(sb.blocked && sb.n >= 60 && sb.std && !pg._errs.length, `cockpit: with storage blocked it starts and switches to the 2017–2022 standby instruments ${JSON.stringify(sb)} ${pg._errs.join(' | ')}`);
  await pg.close();
  // the paid mode texts are not in the page (content/c172/cockpit-modes.json → GET /api/cockpit/1): signed out, the lock box and no request;
  // refused (402), «نصوص هذا الوضع لم تصل بعد» with a retry while the sliders and failure buttons still work; the retry loads the checklist
  pg = await page(); await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":null,"config":{}}' }));
  await pg.goto(U + '/c172/cockpit/?flat=1'); await pg.waitForFunction('window.__ck', null, { timeout: 20000 }); await pg.waitForTimeout(300);
  const lk = []; for (const m of ['check', 'sim', 'fail']) { await pg.evaluate((m) => __ck.setMode(m), m); lk.push(/يحتاج كود تفعيل[\s\S]*سيسنا 172/.test(await pg.textContent('#ckMode')) && !!(await pg.$('#ckMode a[href="/account/?next=%2Fc172%2Fcockpit%2F#code"]')) && !(await pg.$('#ckNext, .sims, [data-f]'))); }
  ok(lk.every(Boolean) && pg._ck === 0, `cockpit: signed out, check, sim and fail show the lock box and the page never asks for the texts (${lk}, ${pg._ck} requests)`);
  pg._errs.forEach((e) => fails.push('cockpit signed out: ' + e)); await pg.close();
  pg = await page({ ckSt: 402 }); await pg.goto(U + '/c172/cockpit/?flat=1'); await pg.waitForFunction('window.__ck', null, { timeout: 20000 }); await pg.waitForTimeout(300);
  await pg.evaluate('__ck.setMode("check")'); await pg.waitForSelector('[data-ckretry]', { timeout: 5000 }).catch(() => {});
  const no = await pg.evaluate('({t:document.querySelector("#ckMode").textContent, next:!!document.querySelector("#ckNext"), retry:!!document.querySelector("[data-ckretry]")})');
  await pg.evaluate('__ck.setMode("sim")'); const ns = await pg.evaluate('({t:document.querySelector("#ckMode").textContent, sl:document.querySelectorAll(".sims input[type=range]").length})');
  await pg.evaluate('__ck.setMode("fail")'); await pg.evaluate(() => document.querySelector('[data-f="alt_static"]').click());
  const nf = await pg.evaluate('({t:document.querySelector("#ckMode").textContent, out:document.querySelector("#failOut").textContent, on:document.querySelector("[data-f=alt_static]").getAttribute("aria-pressed")})');
  ok(/نصوص هذا الوضع لم تصل بعد/.test(no.t) && !no.next && no.retry && /نصوص هذا الوضع لم تصل بعد/.test(ns.t) && ns.sl === 6 && !/حرّك المنزلقات/.test(ns.t) && /نصوص هذا الوضع لم تصل بعد/.test(nf.t) && nf.out === '' && nf.on === 'true',
    `cockpit: refused (402), check shows «نصوص هذا الوضع لم تصل بعد» and a retry; sim keeps its six sliders and fail its buttons, without the texts ${JSON.stringify([no.next, no.retry, ns.sl, nf.out, nf.on])}`);
  { let open; pg._ckSt = 200; pg._ckGate = new Promise((o) => (open = o)); await pg.evaluate('__ck.setMode("check")'); await pg.evaluate(() => document.querySelector('[data-ckretry]').click()); await pg.waitForTimeout(150);
    const wait = await pg.evaluate('!!document.querySelector("#ckWait")'); open(); await pg.waitForSelector('#ckNext', { timeout: 5000 }).catch(() => {});
    const got = await pg.evaluate('({next:!!document.querySelector("#ckNext"), t:document.querySelector("#ckMode").textContent})');
    ok(wait && got.next && /الخطوة 1 من 20/.test(got.t) && pg._ck === 2, `cockpit: the retry shows «جارٍ تحميل…» and then the checklist (${wait}, ${got.next}, ${pg._ck} requests)`); }
  pg._errs.forEach((e) => fails.push('cockpit refused: ' + e)); await pg.close();
  // ---- account page («حسابي»): what is open and until when, what ended, what needs a code, the reminder, the journey; no price or subscription
  const PAYWORDS = /\$|IQD|دينار|اشترك|اشتراك|مشترك|جدّد|زين كاش|طريقة الدفع|مدفوع/;
  const SECS = [{ id: 1, name_ar: 'سيسنا 172', path: '/c172', summary_ar: 'وقمرة G1000 NXi-style وكلاسيكية، وA-1-B.', ready: false }];   // the server lists the shown section only (000-visible.js); 2 and 3 can still be open on an old account
  const acctPage = async (body, user) => { const p = await page(); p._acc = body; await p.route('**/api/account', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ email: 't@example.com', name: '', ent: {}, notices: [], progress: {}, sections: SECS, ...p._acc }) }));
    if (user) await p.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { ...ME.user, ...user }, config: {} }) }));
    p._rd = { st: 400, j: { error: 'used' } }; await p.route('**/api/redeem', (r) => r.fulfill({ status: p._rd.st, contentType: 'application/json', body: JSON.stringify(p._rd.j) }));
    await p.goto(U + '/account/'); await p.waitForSelector('#redeem'); return p; };
  pg = await acctPage({ ent: { 1: { live: true, expires_at: '2027-12-01T00:00:00Z' }, 2: { live: true, forever: true, expires_at: '9999-12-31T00:00:00.000Z' }, 3: { live: false, expires_at: '2026-05-01T00:00:00Z' } }, notices: [{ section_id: 1, days_left: 7, expires_at: '2027-12-01T00:00:00Z' }] });
  { const acc = await pg.innerText('#account'), sec = (n) => pg.innerText(`#account [data-sec="${n}"]`);
    ok(/مفتوح حتى .*2027/.test(await sec(1)) && /مفتوح على حسابك/.test(await sec(2)) && /دروس المكتبة/.test(await sec(2)) && !/9999/.test(acc) && !/737|747|A380/.test(acc) && await pg.locator('#account [data-sec]').count() === 2 && !PAYWORDS.test(await pg.innerText('body')), 'account: the Cessna open until a date, and the library lessons a hidden section opened, once, for ever; no airliner named; no price, no subscription, no payment');
    ok(/ينقفل بعد 7 أيام/.test(acc) && /اطلب كوداً جديداً/.test(acc) && /كود التفعيل/.test(acc) && /رحلتي/.test(acc) && !!(await pg.$('#account [data-sec="1"] a[href="/c172/"]')) && !!(await pg.$('#account [data-sec="2"] a[href="/?tab=learn"]')), 'account: the reminder, the code box, the journey, a link into each open section');
    ok(/قيد المراجعة/.test(await sec(1)) && !/قيد المراجعة/.test(await sec(2)), 'account: a section whose lessons are not published yet says so');
    const sum = await pg.textContent('#account [data-sec="1"] p.muted'); ok(/G1000 NXi\u2011style/.test(sum) && /A\u20111\u2011B/.test(sum) && !/\w-\w/.test(sum), 'account: a model name in a section summary does not break at its hyphen (U+2011, also «A-1-B»)'); }
  pg._errs.forEach((e) => fails.push('account: ' + e)); await pg.close();
  pg = await acctPage({ ent: { 3: { live: false, expires_at: '2026-05-01T00:00:00Z' } } }); { const t = await pg.innerText('#account [data-sec="3"]'); ok(/انتهى في .*2026/.test(t) && /دروس المكتبة/.test(t) && !(await pg.$('#account [data-sec="3"] a')) && /يحتاج كود/.test(await pg.innerText('#account [data-sec="1"]')), 'account: an ended section says when it ended and has no link; the Cessna needs a code'); }
  pg._errs.forEach((e) => fails.push('account: ' + e)); await pg.close();
  // ---- the code box (answers mocked; the server side: tests/codes_test.mjs, the whole way: tests/codes_page_test.mjs): each refusal in words, and
  // the success lines of an activation code, a prepaid code and the owner code, on a page drawn again with what is open now
  { const send = async (p, st, j, acc) => { p._rd = { st, j }; if (acc) p._acc = acc; await p.evaluate(() => { document.querySelector('#redeemOut').textContent = ''; document.querySelector('#codeDone')?.remove(); }); await p.fill('#redeem input[name=code]', 'BRJS-AAAA-BBBB-CCCC');
      await p.click('#redeem button'); await p.waitForFunction(() => document.querySelector('#codeDone') || document.querySelector('#redeemOut').textContent !== ''); return p.evaluate(() => (document.querySelector('#codeDone strong') || document.querySelector('#redeemOut')).textContent); };
    const iso = '2027-12-03T10:00:00.000Z', iso2 = '2028-01-02T10:00:00.000Z', F = '9999-12-31T00:00:00.000Z', said = {};
    pg = await acctPage({}); for (const e of ['invalid', 'used', 'revoked', 'expired', 'already_yours', 'already_open', 'not_configured', 'signin', 'server']) said[e] = await send(pg, 400, { error: e });
    ok(/غلط/.test(said.invalid) && /حساب ثاني/.test(said.used) && /ملغي/.test(said.revoked) && /انتهت مدة/.test(said.expired) && /مفعّل على حسابك من قبل/.test(said.already_yours) && /ما استعملنا هذا الكود/.test(said.already_open) && /غير مفعّلة بعد/.test(said.not_configured) && /سجّل الدخول/.test(said.signin) && /تعذّر التفعيل/.test(said.server) && new Set(Object.values(said)).size === 9,
      `account: each refusal has its own words ${JSON.stringify(said)}`);
    const l2 = await send(pg, 400, { error: 'invalid', left: 2 }), l0 = await send(pg, 400, { error: 'invalid', left: 0 }), sl = await send(pg, 429, { error: 'slow_down', retry_min: 12 }); ok(/باقي لك محاولتين/.test(l2) && /آخر محاولة/.test(l0) && /انتظر 12 دقيقة/.test(sl), `account: the tries left and the wait («${l2}» «${l0}» «${sl}»)`);
    const OPEN1 = { ent: { 1: { live: true, forever: true, expires_at: F } } }, t1 = await send(pg, 200, { ok: true, kind: 'code', section_id: 1, sections: [1], expires_at: F, forever: true }, OPEN1);
    ok(t1 === 'تم! انفتح قسم سيسنا 172 على حسابك.' && /مفتوح على حسابك/.test(await pg.innerText('[data-sec="1"]')) && (await pg.evaluate(() => document.activeElement.id)) === 'codeDone', `account: an activation code for ever: «${t1}», the section shows open, the answer has the focus`);
    const t3 = await send(pg, 200, { ok: true, kind: 'sections', sections: [1, 2, 3], days: 365, expires_at: { 1: iso, 2: iso, 3: iso } }); ok(/^تم! انفتحت الأقسام: سيسنا 172 ودروس المكتبة على حسابك حتى .*2027\.$/.test(t3) && !/[٠-٩]/.test(t3), `account: a prepaid code for every section, with the server's date in Western digits («${t3}»)`);
    const t2 = await send(pg, 200, { ok: true, kind: 'sections', sections: [1, 2], days: 365, expires_at: { 1: iso2, 2: iso } }); ok(/^تم! انفتحت الأقسام: سيسنا 172 حتى .*2028، دروس المكتبة حتى .*2027\.$/.test(t2), `account: two sections with different end dates are listed by name («${t2}»)`);
    const tv = await send(pg, 200, { ok: true, section_id: 2, expires_at: iso }); ok(/^تم! انفتح قسم دروس المكتبة على حسابك حتى .*2027\.$/.test(tv), `account: an ordinary old voucher («${tv}»)`);
    ok(!(await pg.$('#account a[href="/admin/"]')), 'account: an ordinary account has no link to the panel'); const to = await send(pg, 200, { ok: true, kind: 'owner', owner: true }); ok(to === 'تم! حسابك صار حساب صاحب الموقع: صلاحيات كاملة.', `account: the owner code («${to}»)`); pg._errs.forEach((e) => fails.push('code box: ' + e)); await pg.close();
    pg = await acctPage({}, { admin: true, owner: true }); ok(!!(await pg.$('#account a[href="/admin/"]')), 'account: the site owner sees a link to the codes panel'); pg._errs.forEach((e) => fails.push('code box: ' + e)); await pg.close(); }
  // ---- L1: after a sign-in, ?next= goes only to a path on this site (a backslash or a tab makes a browser read another host)
  for (const [q, want] of [['/%5Cevil.example/', '/account/'], ['/%09/evil.example/', '/account/'], ['/about/', '/about/']]) {
    pg = await page(); await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":null,"config":{}}' }));
    await pg.route('**/api/auth/login', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ME) }));
    await pg.route((u) => u.hostname === 'evil.example', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>evil</p>' }));   // never reaches the network
    await pg.goto(U + '/account/?next=' + q); await pg.waitForSelector('#si');
    await pg.fill('#si input[name=email]', 't@example.com'); await pg.fill('#si input[name=password]', 'password-123'); await pg.click('#si button[value=login]');
    await pg.waitForURL((u) => !u.search.includes('next='), { timeout: 8000 }).catch(() => {}); const at = new URL(pg.url());
    ok(at.host === new URL(U).host && at.pathname === want, `sign-in with ?next=${q} lands on ${at.host === new URL(U).host ? at.pathname : at.href}`); await pg.close(); }
  { // a new account: the server answers 201 Created, which is a success too
    pg = await page(); await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":null,"config":{}}' }));
    await pg.route('**/api/auth/register', (r) => r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(ME) }));
    await pg.goto(U + '/account/?next=/about/'); await pg.waitForSelector('#si');
    await pg.fill('#si input[name=email]', 't@example.com'); await pg.fill('#si input[name=password]', 'password-123'); await pg.click('#si button[value=register]');
    await pg.waitForURL((u) => u.pathname === '/about/', { timeout: 8000 }).catch(() => {}); const at = new URL(pg.url()), msg = await pg.locator('#siOut').textContent().catch(() => '');
    ok(at.pathname === '/about/', `sign-up (201) lands on /about/, at ${at.pathname} ${msg || ''}`); await pg.close(); }
  // the detailed part card (GET /api/part/1/<id>, a subscriber) links its lessons at their lowercase paths, as the lesson pages are written
  { const P = JSON.parse(fs.readFileSync(path.join(path.dirname(__dirname), 'content/c172/parts/propeller.json'), 'utf8'));
    pg = await page(); await pg.route('**/api/part/1/propeller', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ part: P, facts: {} }) }));
    await pg.goto(U + '/c172/parts/propeller/'); await pg.waitForSelector('#partDetail h2', { timeout: 15000 }).catch(() => {});
    const ch = await pg.evaluate('[...document.querySelectorAll("#partDetail a.chip[href^=\\"/c172/lessons/\\"]")].map((a)=>a.getAttribute("href"))');
    ok(P.lessons.length > 0 && ch.length === P.lessons.length && ch.every((h, i) => h === `/c172/lessons/${P.lessons[i][0] === 'E' ? 'engineer' : 'pilot'}/${P.lessons[i].toLowerCase()}/`) && !pg._errs.length,
      `part page: the paid card's ${ch.length} lesson links use lowercase paths ${JSON.stringify(ch)} ${pg._errs.join(' ')}`); await pg.close(); }
  // one GET /api/auth/me per v2 page (common.js me() keeps the promise): the account chip, the progress sync, the section cards and the
  // cockpit (cockpit/main.js asks me() too) all ask at load; the cockpit still opens paid for a subscriber and free for a visitor
  for (const [p, who] of [['/c172/cockpit/?flat=1', 'sub'], ['/c172/cockpit/?flat=1', 'visitor'], ['/c172/', 'sub'], ['/c172/parts/', 'sub'], ['/c172/lessons/', 'sub'], ['/account/', 'sub'], ['/about/', 'visitor']]) {
    pg = await page(who === 'visitor' ? { me: { user: null, config: {} } } : {}); await pg.goto(U + p, { waitUntil: 'load' });
    if (p === '/c172/cockpit/?flat=1') await pg.waitForFunction('window.__ck', null, { timeout: 30000 });
    // a subscriber's chip is drawn from the answer: on a busy machine that can take longer than the 2.5 s left here for a second request
    if (who === 'sub') await pg.waitForFunction(() => { const c = document.getElementById('acctChip'); return c && c.textContent.trim() && !/تسجيل الدخول/.test(c.textContent); }, null, { timeout: 20000 }).catch(() => {});
    await pg.waitForTimeout(2500);
    const ck = p === '/c172/cockpit/?flat=1' ? await pg.evaluate('__ck.paid') : null, chip = await pg.evaluate('(document.getElementById("acctChip")||{}).textContent||""');
    ok(pg._me === 1 && (ck === null || ck === (who === 'sub')) && (who === 'sub' ? !/تسجيل الدخول/.test(chip) : /تسجيل الدخول/.test(chip)) && !pg._errs.length,
      `${p} (${who === 'sub' ? 'a subscriber' : 'a visitor'}) makes exactly one /api/auth/me request (${pg._me})${ck === null ? '' : `, the cockpit opens ${ck ? 'paid' : 'free'}`}, chip «${chip.trim()}» ${pg._errs.join(' ')}`); await pg.close(); }
  await b.close(); srv.close(); oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  console.log(fails.length ? `V2 UI FAILED: ${fails.length}` : `V2 UI OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
