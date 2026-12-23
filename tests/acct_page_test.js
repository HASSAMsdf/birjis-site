// Accounts and activation codes in the page (x_acct.js + x_acct~signin.js), the server mocked by intercepting /api/auth/* and /api/redeem: the
// sign-in screen comes first and never again once signed in, the locks (every lesson, the sub-parts: nothing is free), the code box and every
// answer it can get, the reminder before a timed section closes, an offline student, a deployment without the function, the Claude demo copy,
// no price or payment anywhere, English and 360 px. The server's own rules: tests/codes_test.mjs.
// usage: node tests/acct_page_test.js        (after ./build.sh && python3 tools/mksite.py)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const { NLFAKE } = require('./lib/nl_badge.cjs');   // the Netlify free-plan badge, faked as Netlify adds it (1d)
const ROOT = path.dirname(__dirname), SITE = ROOT + '/dist/site', OUT = __dirname + '/acct_out';
// v2 splits the airliner library out of the site page (tools/pages/legacy_split.mjs) and locks it by section (tests/regression.js checks each lock).
// o.split serves that page, as the website does; the rest use the page saved before the split, which the Claude copy and an unsplit package are.
const UNSPLIT = ROOT + '/build/site-unsplit/index.html';
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'application/javascript', '.woff2': 'font/woff2' };
const fails = []; let n = 0; const ok = (c, what) => { n++; if (!c) { fails.push(what); console.log('FAIL', what); } };
const PAY = /\$|دينار|اشتراك|اشترك|مشترك|زين كاش|ZainCash|subscri|per year|price/i;   // nothing about paying, anywhere
const U = (o) => Object.assign({ email: 's@example.com', name: '', paidUntil: Date.now() + 20 * 864e5, active: true, admin: false, google: false, password: true }, o);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = p === '/index.html' && fs.existsSync(UNSPLIT) ? UNSPLIT : path.join(SITE, p);
    if (!(f.startsWith(SITE) || f === UNSPLIT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const URL = `http://127.0.0.1:${srv.address().port}/`;
  const b = require('./lib/all_aircraft.cjs')(await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }));   // with the hidden airliners too: their sub-part cards
  async function open(me, o = {}) {
    const ctx = o.ctx || await b.newContext({ viewport: { width: o.w || 400, height: 820 }, serviceWorkers: 'block' }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push('page error: ' + String(e).slice(0, 200)));
    pg.on('console', m => { if (m.type() === 'error' && !(o.allowNet && /Failed to load resource|ERR_FAILED/.test(m.text()))) errs.push('console: ' + m.text().slice(0, 200)); });
    await pg.route('**/api/auth/me', r => me === 'down' ? r.abort('failed') : me === '404' ? r.fulfill({ status: 404, body: 'nf' }) : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: me, config: { google: '', pay: o.pay || '', priceIqd: 0 } }) }));
    await pg.route('**/api/auth/login', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: o.loginAs || U() }) }));
    await pg.route('**/api/auth/register', r => r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ user: U({ active: false, paidUntil: 0, email: 'new@example.com' }) }) }));
    pg._red = []; await pg.route('**/api/redeem', r => { const c = r.request().postDataJSON().code; pg._red.push(c); const a = o.codes(c); if (a.me) me = a.me; r.fulfill({ status: a.st, contentType: 'application/json', body: JSON.stringify(a.j) }); });
    if (o.split) await pg.route('**/api/legacy/**', r => { const live = me && (me.admin || Object.entries(me.ent || {}).some(([k, e]) => k > 1 && e.live)); pg._leg = (pg._leg || 0) + 1;
      r.fulfill({ status: live ? 200 : 402, contentType: 'application/json', body: JSON.stringify(live ? { lesson: { intro: ['نص الدرس من الخادم'], secs: [], quiz: [] } } : { error: 'subscribers_only' }) }); });
    if (o.owner !== undefined) await pg.addInitScript(own => { window.claude = { use: async n => n === 'user' ? { isOwner: async () => own } : null }; }, o.owner);   // Claude's viewer: who is looking
    if (o.split) await pg.route(u => u.pathname === '/', r => r.fulfill({ status: 200, contentType: TYPES['.html'], body: fs.readFileSync(SITE + '/index.html', 'utf8') }));   // the website's page as published (v2, split)
    if (o.demo) await pg.route(u => u.pathname === '/', async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()).replace(/<meta name="birjis-acct" content="[a-z]+">/, '') }); });
    await pg.goto(URL + (o.q || ''), { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof acGateSync==="function"', null, { timeout: 30000 }); await pg.waitForTimeout(900);
    if (o.en) { await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(600); }
    return { ctx, pg, errs };
  }
  const gate = pg => pg.evaluate('({on:!!document.getElementById("acGate"), inert:!!document.querySelector(".top")&&document.querySelector(".top").closest("[inert]")!==null, text:(document.getElementById("acGate")||{}).innerText||""})');
  const lesson = async (pg, bk, i) => { await pg.evaluate(`setTab("learn")`); await pg.waitForTimeout(400); await pg.evaluate(`lrnOpen(${JSON.stringify(bk)},${i},false)`); await pg.waitForTimeout(250);
    return pg.evaluate('({canvas:!!document.querySelector("#lArt #lCv"), lock:!!document.querySelector("#lArt .acLock"), locks:document.querySelectorAll("#lIdx [data-lock]").length, text:(document.querySelector("#lArt .acLock")||{}).textContent||""})'); };
  const card = async (pg, id) => { await pg.evaluate(`setTab("parts"); select(${JSON.stringify(id)})`); await pg.waitForTimeout(350);
    return pg.evaluate('({lock:!!document.querySelector("#cSum .acLock"), comps:document.getElementById("cComp").children.length})'); };
  const done = async (S, tag) => { S.errs.forEach(e => ok(false, `${tag}: ${e}`)); await S.ctx.close(); };

  // 1. a new visitor: the sign-in screen first, the app behind it does not take clicks; no welcome intro
  let S = await open(null); let G = await gate(S.pg);
  ok(G.on && G.inert && /سجّل دخولك لتبدأ/.test(G.text) && /بكود تفعيل/.test(G.text) && !PAY.test(G.text) && /للاستخدام التعليمي فقط/.test(G.text), '1 sign-in screen first, app inert ' + JSON.stringify({ on: G.on, inert: G.inert }));
  ok(await S.pg.evaluate('!document.getElementById("bwW")&&BW_INTRO===false'), '1 no welcome intro');
  // 1b. the policy pages from the screen's footer, next to the notice: Arabic, reached by Tab from the language switch (focus stays in the
  // screen: the app behind is inert), and by a tap on a phone
  const PL = ['/privacy/', '/terms/'], links = () => S.pg.evaluate('[...document.querySelectorAll("#acGate .acGateFt nav.acGateLinks a")].map(a=>[a.getAttribute("href"),a.textContent.trim(),Math.round(a.getBoundingClientRect().height)])');
  let LK = await links(); ok(LK.map((x) => x[0]).join() === PL.join() && LK.map((x) => x[1]).join() === 'الخصوصية,الشروط' && LK.every((x) => x[2] >= 44), '1b the sign-in screen links privacy and terms in Arabic, 44 px tall ' + JSON.stringify(LK));
  await S.pg.focus('#acGate [data-acglang=en]'); const tabs = [];
  for (let i = 0; i < 2; i++) { await S.pg.keyboard.press('Tab'); tabs.push(await S.pg.evaluate('(a=>[a.getAttribute("href")||a.tagName, !!a.closest("#acGate")])(document.activeElement)')); }
  ok(tabs.map((x) => x[0]).join() === PL.join() && tabs.every((x) => x[1]) && (await gate(S.pg)).inert, '1b Tab after the language switch goes to the two links, inside the screen, the app still inert ' + JSON.stringify(tabs));
  await S.pg.screenshot({ path: `${OUT}/gate-400.png` });
  await S.pg.click('#acGate [data-acgm=new]'); ok(/أنشئ حسابك/.test((await gate(S.pg)).text), '1 switch to «create an account»');
  await S.pg.click('#acGate [data-acgm=login]');
  await S.pg.fill('#acGate input[name=email]', 's@example.com'); await S.pg.fill('#acGate input[name=password]', 'correct horse'); await S.pg.click('#acGate button[type=submit]');
  await S.pg.waitForFunction('!document.getElementById("acGate")'); G = await gate(S.pg);
  ok(!G.on && !G.inert && await S.pg.evaluate('ACCT.user.email') === 's@example.com', '1 after sign-in the screen goes and the app works');
  let L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '1 full access: a lesson opens');
  const SUBV = await S.pg.evaluate('Object.keys(PARTS).find(id=>PARTS[id].parent&&partVisible(id)&&PARTS[id].comps.length)');
  let C = await card(S.pg, SUBV); ok(!C.lock && C.comps > 0, '1 full access: sub-part details');
  const ctx = S.ctx; S.errs.forEach(e => ok(false, '1: ' + e));
  // 2. the same device later: no sign-in screen, not even for a moment (the device remembers); server unreachable keeps the lessons open
  S = await open('down', { ctx, allowNet: true }); G = await gate(S.pg); ok(!G.on, '2 remembered device: no sign-in screen while the server is unreachable');
  L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '2 offline, full access keeps the lessons'); await S.pg.close();
  S = await open(U(), { ctx }); ok(!(await gate(S.pg)).on, '2 signed in: no sign-in screen'); await done(S, '2');
  // 3. a signed-in student without a code: every lesson is locked (the first of a book too), the sub-parts, not the main parts
  S = await open(U({ active: false, paidUntil: 0 }));
  L = await lesson(S.pg, 'itf', 0); ok(!L.canvas && L.lock, '3 the first lesson of the library is locked: nothing is free');
  L = await lesson(S.pg, 'foa', 6); ok(!L.canvas && L.lock && L.locks === 19 && /يحتاج كود تفعيل/.test(L.text) && !PAY.test(L.text), '3 a lock on each of the 19 lessons of its book, and it speaks of a code ' + JSON.stringify([L.locks, L.text]));
  C = await card(S.pg, 'radome'); ok(!C.lock && C.comps > 0, '3 a main part is open'); C = await card(S.pg, SUBV); ok(C.lock && C.comps === 0, '3 a sub-part is locked');
  ok(/يحتاج كود|تحتاج كود/.test(await S.pg.evaluate(id => aiLocalAnswer(PARTS[id].ar).text, SUBV)), '3 offline Meyslon does not quote a locked part');
  ok(await S.pg.evaluate('typeof acPlansOpen==="undefined"&&!document.querySelector("#acPlans,[data-acplans],[data-acpay]")'), '3 the subscription window is gone'); await done(S, '3');
  // 4. the website: «عندي كود» on a lock opens the account window at the code box; each answer of the server in words, then the right code opens the section
  const ANS = { WRONG: { st: 400, j: { ok: false, error: 'invalid', left: 3 } }, LAST: { st: 400, j: { ok: false, error: 'invalid', left: 0 } }, USED: { st: 400, j: { ok: false, error: 'used' } }, REVOKED: { st: 400, j: { ok: false, error: 'revoked' } }, EXPIRED: { st: 400, j: { ok: false, error: 'expired' } }, MINE: { st: 400, j: { ok: false, error: 'already_yours' } },
    SLOW: { st: 429, j: { ok: false, error: 'slow_down', retry_min: 12 } }, OFF: { st: 503, j: { ok: false, error: 'not_configured' } }, RIGHT: { st: 200, j: { ok: true, kind: 'code', section_id: 2, sections: [2], expires_at: '9999-12-31T00:00:00.000Z', forever: true }, me: U({ active: false, paidUntil: 0, ent: { 2: { live: true, forever: true, expires_at: '9999-12-31T00:00:00.000Z' } } }) } };
  for (const w of [390, 1280]) { S = await open(U({ active: false, paidUntil: 0, ent: {} }), { w, split: true, codes: (c) => ANS[c] });
    L = await lesson(S.pg, 'itf', 0); ok(L.lock && !L.canvas && !S.pg._leg, `4 ${w}: the lesson is locked and its text was not asked for`);
    await S.pg.click('#lArt .acLock [data-accode]'); ok(await S.pg.evaluate('document.getElementById("acDlg").open&&document.activeElement.name==="code"'), `4 ${w}: «عندي كود» opens the account window, the cursor in the code box`);
    const say = async (c) => { await S.pg.fill('#acDlg [data-acf=code] input', c); await S.pg.click('#acDlg [data-acf=code] [type=submit]'); await S.pg.waitForFunction((n) => { const b = document.querySelector('#acDlg [data-acf=code] [type=submit]'), m = document.querySelector('#acDlg .acMsg'); return m && (!b || !b.disabled) && m.textContent !== n; }, S.pg._last || '', { timeout: 8000 }); return (S.pg._last = await S.pg.textContent('#acDlg .acMsg')); };
    if (w === 390) await S.pg.screenshot({ path: `${OUT}/code-box-390.png` }); const got = {}; for (const c of ['WRONG', 'USED', 'REVOKED', 'EXPIRED', 'MINE', 'SLOW', 'OFF', 'LAST']) got[c] = await say(c);
    ok(/الكود غلط.*باقي لك 3 محاولات/.test(got.WRONG) && /آخر محاولة/.test(got.LAST) && /حساب ثاني/.test(got.USED) && /ملغي/.test(got.REVOKED) && /انتهت مدة/.test(got.EXPIRED) && /حسابك من قبل/.test(got.MINE) && /انتظر 12 دقيقة/.test(got.SLOW) && /غير مفعّلة بعد/.test(got.OFF), `4 ${w}: wrong, used, revoked, expired, already active, too many tries, not switched on: each has its own words ` + JSON.stringify(got));
    ok(await S.pg.evaluate('document.querySelector("#acDlg .acMsg").getAttribute("role")==="alert"&&document.querySelector("#acDlg [data-acf=code] input").value==="LAST"') && (await lesson(S.pg, 'itf', 0)).lock, `4 ${w}: the answer is an alert, the typed code stays to be corrected, the lesson stays locked`);
    await S.pg.evaluate('acCodeOpen()'); if (w === 390) await S.pg.screenshot({ path: `${OUT}/code-wrong-390.png` });
    const done1 = await say('RIGHT'); ok(/^تم! انفتح قسم بوينغ 737 على حسابك\.$/.test(done1) && /مفتوح على طول/.test(await S.pg.textContent('#acDlg .acState')), `4 ${w}: the right code: «${done1}», and the account says it is open for good`); await S.pg.screenshot({ path: `${OUT}/code-ok-${w}.png` });
    await S.pg.click('#acDlg [data-acx]'); L = await lesson(S.pg, 'itf', 0); await S.pg.waitForTimeout(500); L = await S.pg.evaluate('({lock:!!document.querySelector("#lArt .acLock"),t:document.querySelector("#lArt").innerText})'); ok(!L.lock && S.pg._leg >= 1, `4 ${w}: the lesson is asked from the server now and opens`);
    ok(await S.pg.evaluate('![localStorage,sessionStorage].some(s=>/RIGHT|WRONG/.test(JSON.stringify(s)))'), `4 ${w}: no code is kept on the device`);
    const bad = await S.pg.evaluate((re) => { const x = new RegExp(re, 'i'), out = []; for (const t of ['home', 'parts', 'learn']) { setTab(t); const m = document.body.innerText.match(x); if (m) out.push(t + ': ' + m[0]); } return out; }, PAY.source); ok(!bad.length, `4 ${w}: no price, payment or subscription on Home, the parts or the lessons ` + bad.join(' ')); S.errs = S.errs.filter((e) => !/Failed to load resource/.test(e)); await done(S, '4 ' + w); }
  // 4b. a section opened for a limited time, 3 days left: the reminder, which can be hidden; for good, or far away: no reminder
  const tm = (d) => U({ active: false, paidUntil: 0, ent: { 1: { live: true, forever: false, expires_at: new Date(Date.now() + d * 864e5).toISOString() } } });
  S = await open(tm(2.5), { split: true, w: 1280 }); const RB = await S.pg.evaluate('(document.getElementById("acBan")||{}).textContent||""'); ok(/سيسنا 172 ينقفل بعد 3 أيام/.test(RB) && /كوداً جديداً/.test(RB) && !PAY.test(RB), '4b reminder: closes in 3 days, ask for a new code ' + RB);
  await S.pg.click('#acBan [data-accode]'); ok(await S.pg.evaluate('document.activeElement.name==="code"'), '4b its button opens the code box'); await S.pg.keyboard.press('Escape');
  await S.pg.click('#acBan [data-acbx]'); ok(await S.pg.evaluate('!document.getElementById("acBan")'), '4b reminder can be hidden'); await done(S, '4b');
  S = await open(tm(40), { split: true }); ok(await S.pg.evaluate('!document.getElementById("acBan")'), '4b 40 days left: no reminder'); await done(S, '4b far');
  // 5. a deployment without the account function: no sign-in screen, nothing locked
  S = await open('404', { allowNet: true }); ok(!(await gate(S.pg)).on, '5 no function: no sign-in screen'); L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '5 no function: nothing locked'); await done(S, '5');
  // 6. the Claude copy (no meta tag): a preview of the sign-in screen and the account window; no request to any account API, nothing unlocked
  S = await open(null, { demo: true }); const calls = []; S.pg.on('request', q => { if (/\/api\//.test(q.url())) calls.push(q.url()); });
  G = await gate(S.pg); ok(G.on && /نسخة معاينة/.test(G.text), '6 preview: the sign-in screen shows, marked as a preview');
  await S.pg.fill('#acGate input[name=email]', 'p@example.com'); await S.pg.fill('#acGate input[name=password]', 'any password'); await S.pg.click('#acGate button[type=submit]');
  await S.pg.waitForFunction('!document.getElementById("acGate")'); ok(await S.pg.evaluate('ACCT.user&&ACCT.user.email==="p@example.com"&&!localStorage.getItem("birjis-preview-user").includes("any password")'), '6 preview sign-in kept on this device, no password stored');
  L = await lesson(S.pg, 'foa', 6); ok(L.lock && !L.canvas, '6 preview: a lesson stays locked');
  ok(/نسخة معاينة/.test(L.text) && !(await S.pg.$('#lArt .acLock button')), '6 preview: the lock says codes are for the website, with no button'); await S.pg.evaluate('acCodeOpen()');
  await S.pg.fill('#acDlg [data-acf=code] input', 'BRJS-AAAA-BBBB-CCCC'); await S.pg.click('#acDlg [data-acf=code] [type=submit]'); await S.pg.waitForSelector('#acDlg .acMsg');
  ok(/على موقع بيرجس/.test(await S.pg.textContent('#acDlg .acMsg')) && await S.pg.evaluate('!ACCT.user.active&&!ACCT.user.ent'), '6 preview: a code says it works on the website, nothing unlocked');
  await S.pg.keyboard.press('Escape'); await S.pg.reload(); await S.pg.waitForFunction('typeof acGateSync==="function"'); await S.pg.waitForTimeout(800);
  ok(!(await gate(S.pg)).on, '6 preview: signed in once on this device, no sign-in screen after a reload'); ok(calls.length === 0, '6 preview: no account API request ' + calls.join(' ')); await done(S, '6');
  // 6b. the owner opens the Claude copy: Claude says so (user.isOwner), full permissions without any password in the page
  S = await open(null, { demo: true, owner: true }); await S.pg.waitForFunction('ACCT.owner===true', null, { timeout: 5000 });
  ok(!(await gate(S.pg)).on, '6b owner: no sign-in screen');
  L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '6b owner: a lesson opens'); C = await card(S.pg, SUBV); ok(!C.lock && C.comps > 0, '6b owner: sub-part details open');
  await S.pg.click('#acBtn'); ok(/صلاحيات كاملة/.test(await S.pg.evaluate('document.querySelector("#acDlg .acBody").textContent')), '6b owner: the account says full permissions');
  ok(await S.pg.evaluate('!/@|AB_MAIL|email===|pw===/.test(acOwnerCheck.toString())'), '6b the owner is recognised by Claude, not by an email or password written in the page'); await done(S, '6b');
  S = await open(null, { demo: true, owner: false }); await S.pg.waitForTimeout(400); ok((await gate(S.pg)).on && await S.pg.evaluate('!ACCT.owner'), '6c a visitor who is not the owner gets the preview sign-in'); await done(S, '6c');
  // 6e. the site's owner (the one-time owner code: the server sends owner and admin): everything open, and the normal account view with
  // sign-out and the admin tools, not the Claude copy's text
  S = await open(U({ email: 'boss@example.com', active: false, paidUntil: 0, admin: true, owner: true })); ok(!(await gate(S.pg)).on, '6e site owner: no sign-in screen');
  L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '6e site owner: a lesson opens');
  await S.pg.click('#acBtn'); const OW = await S.pg.evaluate('(b=>({t:b.textContent, out:!!b.querySelector("[data-acout]"), adm:!!b.querySelector(".acAdmin")}))(document.querySelector("#acDlg .acBody"))');
  ok(/صاحب الموقع: صلاحيات كاملة/.test(OW.t) && !/Claude/.test(OW.t) && OW.t.includes('boss@example.com') && OW.out && OW.adm, '6e site owner: full permissions, with sign-out and the admin tools ' + JSON.stringify({ ...OW, t: OW.t.slice(0, 90) })); await done(S, '6e');
  // 6d. the language switch on the sign-in screen shows which language is on, and Arabic is one tap away
  S = await open(null); await S.pg.click('#acGate [data-acglang=en]'); await S.pg.waitForTimeout(400);
  ok(await S.pg.evaluate('IL.lang==="en"&&document.querySelector("#acGate [data-acglang=en]").getAttribute("aria-pressed")==="true"'), '6d English selected and shown as selected');
  await S.pg.click('#acGate [data-acglang=ar]'); await S.pg.waitForTimeout(400); ok(await S.pg.evaluate('IL.lang==="ar"&&localStorage.getItem("birjis-lang")!=="en"'), '6d back to Arabic in one tap'); await done(S, '6d');
  // 7. signed out inside the page (the account button): «عندي كود» asks to sign in first, says why, and the code box has the cursor after that
  S = await open(null, { split: true, loginAs: U({ active: false, paidUntil: 0, ent: {} }) }); await S.pg.evaluate('acGateHide(); acGateNeeded; ACCT.login=false; acCodeOpen()');
  ok(/سجّل دخولك أولاً/.test(await S.pg.textContent('#acDlg .acState')), '7 signed out: sign in first, then the code'); await S.pg.fill('#acDlg input[name=email]', 's@example.com'); await S.pg.fill('#acDlg input[name=password]', 'correct horse'); await S.pg.click('#acDlg [type=submit]');
  await S.pg.waitForSelector('#acDlg [data-acf=code]'); ok(await S.pg.evaluate('document.activeElement.name==="code"'), '7 after sign-in the cursor is in the code box'); await done(S, '7');
  // 8. English
  S = await open(null, { en: true, w: 1280 }); G = await gate(S.pg); ok(/Sign in to start/.test(G.text) && !/[ء-ي]/.test(G.text.replace('العربية', '')), '8 English sign-in screen: ' + G.text.slice(0, 60).replace(/\s+/g, ' '));
  await S.pg.screenshot({ path: `${OUT}/gate-1280-en.png` }); await done(S, '8');
  // 9. 360 px: the sign-in screen and the account window fit
  S = await open(null, { w: 360 }); const gb = await S.pg.evaluate('(r=>[r.left,r.right])(document.querySelector(".acGateC").getBoundingClientRect())'); ok(gb[0] >= 0 && gb[1] <= 360, '9 sign-in screen fits 360 px ' + gb); await done(S, '9');
  S = await open(U({ active: false, paidUntil: 0 }), { w: 360 }); await S.pg.evaluate('acCodeOpen()'); await S.pg.waitForSelector('#acDlg[open]');
  const pb = await S.pg.evaluate('(r=>[r.left,r.right,document.getElementById("acDlg").scrollWidth<=document.getElementById("acDlg").clientWidth+1])(document.getElementById("acDlg").getBoundingClientRect())'); ok(pb[0] >= 0 && pb[1] <= 360 && pb[2], '9 the account window with the code box fits 360 px ' + pb); await done(S, '9b');
  // 1c. the policy links open their pages: Enter on a focused link, and a tap on a phone (390 px, touch); the Claude copy has no such pages,
  // so its sign-in screen shows no links; in English they read Privacy, Terms
  for (const [how, href] of [['Enter', '/terms/'], ['tap', '/privacy/']]) {
    const ctx = how === 'tap' ? await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }) : null; S = await open(null, ctx ? { ctx } : {});
    if (how === 'Enter') { await S.pg.focus(`#acGate a[href="${href}"]`); await S.pg.keyboard.press('Enter'); } else await S.pg.tap(`#acGate a[href="${href}"]`);
    await S.pg.waitForURL((u) => u.pathname === href, { timeout: 8000 }).catch(() => {}); const at = S.pg.url().replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0];   // URL is the server's address here
    ok(at === href, `1c ${how} on «${href}» in the sign-in screen opens it (at ${at})`); S.errs = S.errs.filter((e) => !/Failed to load resource/.test(e)); await done(S, '1c ' + how); }
  S = await open(null, { demo: true, owner: false }); await S.pg.waitForTimeout(400); ok((await gate(S.pg)).on && await S.pg.evaluate('!document.querySelector("#acGate .acGateLinks")&&!document.querySelector("#acGate a[href^=\'/\']")'), '1c the Claude copy: the sign-in screen links no site page'); await done(S, '1c demo');
  S = await open(null, { en: true }); const LE = await S.pg.evaluate('[...document.querySelectorAll("#acGate .acGateLinks a")].map(a=>a.getAttribute("href")+" "+a.textContent.trim())');
  ok(LE.join() === '/privacy/ Privacy,/terms/ Terms' && await S.pg.evaluate('document.querySelector("#acGate .acGateLinks").getAttribute("aria-label")') === 'Policies', '1c English: ' + JSON.stringify(LE)); await done(S, '1c en');
  // 1d. the website's page as published (dist/site) with the Netlify badge (tests/lib/nl_badge.cjs fakes it): nothing of the sign-in screen is ever under it: the screen's box ends at
  // the badge's top edge (app.html, html.nlBadge .acGate), so on first view every link, button and field in view takes a tap at its centre,
  // and scrolled to the end a raw tap at a policy link's centre (no auto-scroll, as a finger) opens its page. Until 2026-12-06 the links,
  // the screen's last row, sat under the badge on first view at 390x844 in English and 375x812 in Arabic, and a tap opened the badge's card
  for (const [w, h, en] of [[390, 844, true], [375, 812, false]]) for (const href of PL) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); await ctx.addInitScript(NLFAKE);
    S = await open(null, { ctx, en, split: true }); await S.pg.waitForFunction('document.documentElement.classList.contains("nlBadge")', null, { timeout: 8000 }).catch(() => {});
    const look = () => S.pg.evaluate(() => { const g = document.getElementById('acGate'), gr = g.getBoundingClientRect(), f = document.getElementById('nl-badge-frame'), bad = [];
      for (const e of g.querySelectorAll('a[href],button,input')) { const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2; if (!r.width || y < gr.top || y >= gr.bottom) continue;
        const hit = document.elementFromPoint(x, y); if (!(hit === e || e.contains(hit))) bad.push((e.getAttribute('href') || e.textContent.trim().slice(0, 16) || e.name) + ' -> ' + (hit ? hit.tagName + '#' + hit.id : null)); }
      return { badge: document.documentElement.classList.contains('nlBadge'), end: Math.round(gr.bottom), fTop: f ? Math.round(f.getBoundingClientRect().top) : null, scrolls: g.scrollHeight > g.clientHeight + 1, bad }; });
    const first = await look(); await S.pg.evaluate('(g=>{ g.scrollTop=g.scrollHeight; })(document.getElementById("acGate"))'); await S.pg.waitForTimeout(300); const last = await look();
    const c = await S.pg.evaluate((href) => { const r = document.querySelector(`#acGate a[href="${href}"]`).getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2]; }, href);
    await S.pg.touchscreen.tap(c[0], c[1]); await S.pg.waitForURL((u) => u.pathname === href, { timeout: 8000 }).catch(() => {}); const at = S.pg.url().replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0];
    ok(first.badge && first.end === first.fTop && !first.bad.length && !last.bad.length && at === href, `1d ${w}x${h} ${en ? 'English' : 'Arabic'} with the badge: the sign-in screen ends at the badge's top (${first.end} = ${first.fTop}${first.scrolls ? ', it scrolls' : ''}), everything in view takes a tap on first view and scrolled to the end, and a finger's tap at «${href}» opens it (at ${at}) ${JSON.stringify({ first: first.bad, last: last.bad })}`);
    S.errs = S.errs.filter((e) => !/Failed to load resource/.test(e)); await done(S, '1d ' + w + ' ' + href); }
  await b.close(); srv.close();
  console.log(fails.length ? `ACCOUNT PAGE FAILED: ${fails.length} of ${n}` : `ACCOUNT PAGE OK: ${n} checks`); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
