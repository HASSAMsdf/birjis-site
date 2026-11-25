// Accounts and the subscription in the page (x_acct.js): the server is mocked by intercepting /api/auth/*. Checks the locks
// (lesson 26 and on, detailed sub-parts), signing in through the dialog, staying signed in, offline subscribers, a deployment
// without the function (everything open), the Claude demo copy (no meta tag), the return from ZainCash, English, and 360 px.
// usage: node tests/acct_page_test.js        (after ./build.sh && python3 tools/mksite.py)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.dirname(__dirname), SITE = ROOT + '/dist/site';
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'application/javascript', '.woff2': 'font/woff2' };
const fails = []; let n = 0; const ok = (c, what) => { n++; if (!c) { fails.push(what); console.log('FAIL', what); } };
const USER = { email: 's@example.com', name: '', paidUntil: Date.now() + 20 * 864e5, active: true, admin: false, google: false, password: true };
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const URL = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(me, o = {}) {
    const ctx = o.ctx || await b.newContext({ viewport: { width: o.w || 400, height: 820 } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push('page error: ' + String(e).slice(0, 200)));
    pg.on('console', m => { if (m.type() === 'error' && !(o.allowNet && /Failed to load resource|ERR_FAILED/.test(m.text()))) errs.push('console: ' + m.text().slice(0, 200)); });
    await pg.route('**/api/auth/me', r => me === 'down' ? r.abort('failed') : me === '404' ? r.fulfill({ status: 404, body: 'nf' }) : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: me, config: { google: '', pay: o.pay || '', priceIqd: 0 } }) }));
    await pg.route('**/api/auth/login', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: USER }) }));
    if (o.demo) await pg.route(u => u.pathname === '/', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace('<meta name="birjis-acct" content="on">', '') }); });
    await pg.goto(URL + (o.q || ''), { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof acLocked==="function"', null, { timeout: 30000 }); await pg.waitForTimeout(900);
    if (o.en) { await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(600); }
    return { ctx, pg, errs };
  }
  const lesson = async (pg, b, i) => { await pg.evaluate(`setTab("learn")`); await pg.waitForTimeout(400); await pg.evaluate(`lrnOpen(${JSON.stringify(b)},${i},false)`); await pg.waitForTimeout(250);
    return pg.evaluate('({canvas:!!document.querySelector("#lArt #lCv"), lock:!!document.querySelector("#lArt .acLock"), locks:document.querySelectorAll("#lIdx [data-lock]").length, text:(document.querySelector("#lArt .acLock")||{}).textContent||""})'); };
  const card = async (pg, id) => { await pg.evaluate(`setTab("parts"); select(${JSON.stringify(id)})`); await pg.waitForTimeout(350);
    return pg.evaluate('({lock:!!document.querySelector("#cSum .acLock"), comps:document.getElementById("cComp").children.length, sum:document.getElementById("cSum").textContent.slice(0,60)})'); };
  const done = async (S, tag) => { S.errs.forEach(e => ok(false, `${tag}: ${e}`)); await S.ctx.close(); };
  const MAIN = 'radome';

  // 1. signed out on the site
  let S = await open(null);
  ok(await S.pg.evaluate('document.getElementById("acBtn").dataset.state') === 'out', '1 account button: signed out');
  let L = await lesson(S.pg, 'itf', 18); ok(L.canvas && !L.lock && L.locks === 0, '1 lesson 19 (first book) is free ' + JSON.stringify(L));
  L = await lesson(S.pg, 'foa', 5); ok(L.canvas && !L.lock, '1 lesson 25 is free');
  L = await lesson(S.pg, 'foa', 6); ok(!L.canvas && L.lock && /للمشتركين/.test(L.text) && L.locks === 13, '1 lesson 26 is locked, 13 locks in its book ' + JSON.stringify(L));
  let C = await card(S.pg, MAIN); ok(!C.lock && C.comps > 0, '1 a main part is free ' + JSON.stringify(C));
  const SUBV = await S.pg.evaluate('Object.keys(PARTS).find(id=>PARTS[id].parent&&partVisible(id)&&PARTS[id].comps.length)');
  C = await card(S.pg, SUBV); ok(C.lock && C.comps === 0, '1 a sub-part is locked ' + SUBV + ' ' + JSON.stringify(C));
  const offline = await S.pg.evaluate(id => aiLocalAnswer(PARTS[id].ar).text, SUBV); ok(/للمشتركين/.test(offline), '1 offline Meyslon does not quote a locked part: ' + offline.slice(0, 80));
  // sign in through the dialog
  await S.pg.click('#acBtn'); await S.pg.waitForSelector('#acDlg[open] input[name=email]');
  ok(await S.pg.evaluate('document.querySelector("#acDlg .status").textContent.includes("سنة")'), '1 the dialog says sign-in lasts a year on this device');
  await S.pg.fill('#acDlg input[name=email]', 's@example.com'); await S.pg.fill('#acDlg input[name=password]', 'correct horse'); await S.pg.click('#acDlg button[type=submit]');
  await S.pg.waitForFunction('ACCT.user&&ACCT.user.email==="s@example.com"'); await S.pg.waitForTimeout(300);
  ok(await S.pg.evaluate('document.getElementById("acBtn").dataset.state') === 'paid', '1 after sign-in: subscribed');
  ok(/مشترك حتى/.test(await S.pg.evaluate('document.querySelector("#acDlg .acState").textContent')), '1 the dialog shows the end date');
  await S.pg.keyboard.press('Escape');
  L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock && L.locks === 0, '1 subscriber: lesson 26 opens');
  C = await card(S.pg, SUBV); ok(!C.lock && C.comps > 0, '1 subscriber: the sub-part opens');
  const cache = await S.pg.evaluate('JSON.parse(localStorage.getItem("birjis-acct"))'); ok(cache && cache.e === 's@example.com' && cache.u > Date.now(), '1 subscription remembered on the device');
  const ctx = S.ctx; S.errs.forEach(e => ok(false, '1: ' + e));
  // 2. same device, server unreachable: the remembered subscription keeps the lessons open
  S = await open('down', { ctx, allowNet: true }); L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '2 offline subscriber keeps the lessons');
  await S.ctx.close();
  // 3. a deployment without the account function: everything open, the dialog says so
  S = await open('404', { allowNet: true }); L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '3 no function deployed -> nothing locked');
  await S.pg.click('#acBtn'); ok(/غير مفعّلة/.test(await S.pg.evaluate('document.querySelector("#acDlg .acBody").textContent')), '3 the dialog says accounts are off'); await done(S, '3');
  // 4. the Claude demo copy (no meta tag): locked, the dialog points to the website, no account request at all
  S = await open(null, { demo: true }); const calls = []; S.pg.on('request', q => { if (/\/api\/auth\//.test(q.url())) calls.push(q.url()); });
  L = await lesson(S.pg, 'foa', 6); ok(L.lock && /نسخة تجريبية/.test(L.text), '4 demo copy: lesson 26 locked, says demo');
  await S.pg.click('#acBtn'); ok(/birjis3\.netlify\.app/.test(await S.pg.evaluate('document.querySelector("#acDlg .acBody").textContent')), '4 demo dialog names the website');
  ok(await S.pg.evaluate('ACCT.on') === false && calls.length === 0, '4 demo copy never calls the account API'); await done(S, '4');
  // 5. back from ZainCash
  S = await open(USER, { q: '?paid=1', pay: 'zaincash' }); await S.pg.waitForSelector('#acDlg[open] .acMsg');
  ok(/تم الدفع/.test(await S.pg.evaluate('document.querySelector("#acDlg .acMsg").textContent')) && !/paid=/.test(await S.pg.evaluate('location.search')), '5 paid=1: thanks, and the address is cleaned');
  ok(await S.pg.evaluate('!!document.querySelector("#acDlg [data-acpay=zaincash]")'), '5 ZainCash renew button shown'); await done(S, '5');
  // 6. English
  S = await open(null, { en: true, w: 1280 }); L = await lesson(S.pg, 'foa', 6); ok(/This lesson is for subscribers/.test(L.text) && !/[ء-ي]/.test(L.text), '6 English lock: ' + L.text);
  await S.pg.click('#acBtn'); const t = await S.pg.evaluate('document.querySelector("#acDlg").innerText'); ok(/Sign in/.test(t) && !/[ء-ي]/.test(t), '6 English dialog: ' + t.slice(0, 80).replace(/\s+/g, ' ')); await done(S, '6');
  // 7. 360 px: the header still fits, the dialog fits
  S = await open(null, { w: 360 }); ok(!(await S.pg.evaluate('document.documentElement.scrollWidth>innerWidth+1')), '7 360 px: no sideways scroll with the account button');
  await S.pg.click('#acBtn'); const bx = await S.pg.evaluate('(r=>[r.left,r.right])(document.getElementById("acDlg").getBoundingClientRect())'); ok(bx[0] >= 0 && bx[1] <= 360, '7 the dialog fits 360 px ' + bx); await done(S, '7');
  await b.close(); srv.close();
  console.log(fails.length ? `ACCOUNT PAGE FAILED: ${fails.length} of ${n}` : `ACCOUNT PAGE OK: ${n} checks`); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
