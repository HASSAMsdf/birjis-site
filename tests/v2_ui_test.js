// v2 browser test: the Cessna viewer (pick a part with a real click, toolbar modes, systems, views, environments, tours, engine lab,
// WebGL failure fallback) and the cockpit (both panels, hotspot semantics, explore card, quiz scoring, checklist, simulation, failures,
// lesson highlight). Serves dist/site with a section-1 subscriber. usage: node tests/v2_ui_test.js
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const SITE = path.join(path.dirname(__dirname), 'dist/site');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const ME = { user: { email: 't@example.com', ent: { 1: { live: true, expires_at: '2027-12-01T00:00:00Z' } } }, config: {} };
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(SITE, p); if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o)); const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const fails = [], oks = []; const ok = (c, m) => (c ? oks : fails).push(m);
  const page = async (o = {}) => { const pg = await b.newPage({ viewport: { width: 1280, height: 860 } }); pg._errs = []; pg.on('pageerror', (e) => pg._errs.push(String(e.stack || e).slice(0, 400)));
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ME) })); await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' })); if (o.nogl) await pg.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); return pg; };
  // ---- viewer
  let pg = await page(); await pg.goto(U + '/c172/#viewer'); await pg.waitForFunction('window.__v3d', null, { timeout: 60000 }); await pg.waitForTimeout(1200);
  ok((await pg.evaluate('__v3d.nodes().length')) === 100, 'viewer: 100 named part nodes');
  const c = await pg.evaluate(() => { const r = document.querySelector('.vstage canvas').getBoundingClientRect(); return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.52 }; });
  await pg.evaluate('__v3d.view("side")'); await pg.waitForTimeout(1300); await pg.mouse.click(c.x, c.y); await pg.waitForTimeout(500);
  const card = await pg.evaluate('({open:!document.querySelector(".vcard").hidden, h:(document.querySelector(".vcard h3")||{}).textContent||"", label:document.querySelector(".vlabel")&&getComputedStyle(document.querySelector(".vlabel").parentElement).display!=="none"})');
  ok(card.open && card.h.length > 1, `viewer: a real click on the model picks a part and opens its card («${card.h}»)`); ok(card.label, 'viewer: Arabic label (CSS2D) shown');
  for (const a of ['explode', 'xray', 'cut', 'play', 'flow', 'lab']) { const clk = () => pg.evaluate((a) => document.querySelector(`.vbar [data-a="${a}"]`).click(), a); await clk(); await pg.waitForTimeout(500); ok((await pg.getAttribute(`.vbar [data-a="${a}"]`, 'aria-pressed')) === 'true', `viewer: ${a} on`); await clk(); await pg.waitForTimeout(400); }
  ok(await pg.evaluate('!document.querySelector(".vcut").hidden') === false, 'viewer: cutaway slider hidden again');
  await pg.evaluate('document.querySelector(".vbar [data-a=more]").click()'); for (const [s, v] of [['view', 'inside'], ['system', 'fuel'], ['env', 'hangar'], ['env', 'sky'], ['paint', '2'], ['tour', 'fuel']]) { await pg.evaluate(([s, v]) => { const e = document.querySelector(`.vmore [data-s="${s}"]`); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [s, v]); await pg.waitForTimeout(700); }
  ok(await pg.evaluate('!document.querySelector(".vtour").hidden && /رحلة الوقود/.test(document.querySelector(".vtour").textContent)'), 'viewer: guided tour (fuel) runs');
  await pg.evaluate('document.querySelector(".vtour [data-t=next]").click()'); await pg.waitForTimeout(600); ok(/2\/5/.test(await pg.textContent('.vtour')), 'viewer: tour step 2/5'); await pg.evaluate('document.querySelector(".vtour [data-t=x]").click()');
  await pg.evaluate('__v3d.tour("engine")'); await pg.waitForTimeout(900); ok(/IO-360/.test(await pg.textContent('.vtour')), 'viewer: engine-lab tour'); await pg.evaluate('__v3d.tour("")');
  ok(await pg.evaluate('document.querySelector(".vmore [data-s=pick]").options.length===101'), 'viewer: keyboard part picker lists 100 parts');
  ok(await pg.evaluate('document.querySelectorAll("#viewer details .items li").length===100'), 'viewer: text list of the 100 parts');
  pg._errs.forEach((e) => fails.push('viewer: ' + e)); await pg.close();
  pg = await page({ nogl: true }); await pg.goto(U + '/c172/#viewer'); await pg.waitForTimeout(2500);
  ok(/تعذّر تشغيل العرض/.test(await pg.textContent('#v3d')) && (await pg.evaluate('document.querySelectorAll("#viewer details .items li").length')) === 100, 'viewer: without WebGL a message, retry and the text list'); await pg.close();
  // ---- cockpit
  pg = await page(); await pg.goto(U + '/c172/cockpit/?hl=fuel_selector'); await pg.waitForFunction('window.__ck', null, { timeout: 20000 }); await pg.waitForTimeout(500);
  const sem = await pg.evaluate(() => { const h = [...document.querySelectorAll('.hs')]; return { n: h.length, ok: h.every((x) => x.getAttribute('role') === 'button' && x.getAttribute('tabindex') === '0' && x.getAttribute('aria-label')), ltr: document.querySelector('.ck-svgwrap').getAttribute('dir'), hl: !!document.querySelector('.hs.hl[data-id="fuel_selector"]'), card: !document.getElementById('ckCard').hidden }; });
  ok(sem.n >= 60 && sem.ok, `cockpit: ${sem.n} hotspots with role=button, tabindex=0, aria-label`); ok(sem.ltr === 'ltr', 'cockpit: panel never mirrored (dir=ltr)'); ok(sem.hl && sem.card, 'cockpit: a lesson link highlights its hotspot and opens its card');
  await pg.evaluate('__ck.setMode("quiz")'); let right = 0; for (let i = 0; i < 10; i++) { const want = await pg.evaluate('(document.querySelector("#ckMode h3")||{}).textContent||""'); const id = await pg.evaluate((w) => { const n = w.replace(/^أين: |؟$/g, ''); return [...document.querySelectorAll('.hs')].find((h) => h.getAttribute('aria-label').startsWith(n + ' ('))?.dataset.id; }, want);
    if (!id) break; await pg.evaluate((x) => document.querySelector(`.hs[data-id="${x}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), id); right++; await pg.waitForTimeout(800); }
  ok(/النتيجة: 10 من 10/.test(await pg.textContent('#ckMode')), `cockpit: «where is it?» quiz scores (${right} answered)`);
  await pg.evaluate('__ck.setMode("check")'); ok(/POH/.test(await pg.textContent('#ckMode')) && (await pg.evaluate('document.querySelectorAll(".hs.step").length')) >= 0, 'cockpit: checklist with the POH warning'); await pg.evaluate(() => document.querySelector('#ckNext').click()); await pg.evaluate(() => document.querySelector('#ckNext').click()); ok(await pg.evaluate('!!document.querySelector(".hs.step")'), 'cockpit: checklist highlights the step');
  await pg.evaluate('__ck.setMode("sim"); __ck.S.roll=15; __ck.S.ias=90; __ck.S.vs=1000'); await pg.waitForTimeout(1500); const sim = await pg.textContent('#simOut'); ok(/معدل الانعطاف/.test(sim), 'cockpit: simulation readout'); const vs1 = await pg.evaluate('__ck.S.vsShown'); ok(vs1 > 100 && vs1 < 900, `cockpit: VSI lags (shows ${Math.round(vs1)} of 1000 after 1.5 s)`);
  await pg.evaluate('__ck.setMode("fail")'); await pg.evaluate(() => document.querySelector('[data-f="alt_static"]').click()); ok(/أعلى قليلاً/.test(await pg.textContent('#failOut')), 'cockpit: alternate static demo'); await pg.evaluate(() => document.querySelector('[data-f="backup"]').click()); ok(/الوضع الاحتياطي/.test(await pg.textContent('#failOut')), 'cockpit: DISPLAY BACKUP demo');
  await pg.evaluate(() => document.querySelector('[data-p="classic"]').click()); await pg.waitForTimeout(400); await pg.evaluate('__ck.setMode("fail")'); await pg.evaluate(() => document.querySelector('[data-f="vac"]').click()); ok(/الفاكيوم/.test(await pg.textContent('#failOut')), 'cockpit: classic panel and vacuum failure');
  pg._errs.forEach((e) => fails.push('cockpit: ' + e)); await pg.close();
  await b.close(); srv.close(); oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  console.log(fails.length ? `V2 UI FAILED: ${fails.length}` : `V2 UI OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
