// Accounts in the page (x_acct.js + x_acct~plans.js), the server mocked by intercepting /api/auth/*: the sign-in screen comes
// first and never again once signed in, the locks (lesson 26 and on, sub-parts), the subscription page, the renewal reminder,
// offline subscribers, a deployment without the function, the Claude demo copy, the return from ZainCash, English and 360 px.
// usage: node tests/acct_page_test.js        (after ./build.sh && python3 tools/mksite.py)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const { NLFAKE } = require('./lib/nl_badge.cjs');   // the Netlify free-plan badge, faked as Netlify adds it (1d)
const ROOT = path.dirname(__dirname), SITE = ROOT + '/dist/site', OUT = __dirname + '/acct_out';
// v2 splits the airliner library out of the site page (tools/pages/legacy_split.mjs) and changes the locks to the three sections (tests/regression.js
// checks those). This test keeps checking the monthly model, which the Claude copy and an unsplit package still use: it serves the page saved before the split.
const UNSPLIT = ROOT + '/build/site-unsplit/index.html';
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'application/javascript', '.woff2': 'font/woff2' };
const fails = []; let n = 0; const ok = (c, what) => { n++; if (!c) { fails.push(what); console.log('FAIL', what); } };
const U = (o) => Object.assign({ email: 's@example.com', name: '', paidUntil: Date.now() + 20 * 864e5, active: true, admin: false, google: false, password: true }, o);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = p === '/index.html' && fs.existsSync(UNSPLIT) ? UNSPLIT : path.join(SITE, p);
    if (!(f.startsWith(SITE) || f === UNSPLIT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const URL = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(me, o = {}) {
    const ctx = o.ctx || await b.newContext({ viewport: { width: o.w || 400, height: 820 } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push('page error: ' + String(e).slice(0, 200)));
    pg.on('console', m => { if (m.type() === 'error' && !(o.allowNet && /Failed to load resource|ERR_FAILED/.test(m.text()))) errs.push('console: ' + m.text().slice(0, 200)); });
    await pg.route('**/api/auth/me', r => me === 'down' ? r.abort('failed') : me === '404' ? r.fulfill({ status: 404, body: 'nf' }) : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: me, config: { google: '', pay: o.pay || '', priceIqd: 0 } }) }));
    await pg.route('**/api/auth/login', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: o.loginAs || U() }) }));
    await pg.route('**/api/auth/register', r => r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ user: U({ active: false, paidUntil: 0, email: 'new@example.com' }) }) }));
    await pg.route('**/api/auth/history', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ log: [{ t: Date.now() - 10 * 864e5, m: 1, how: 'zaincash' }, { t: Date.now() - 40 * 864e5, m: 1, how: 'admin' }] }) }));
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
  ok(G.on && G.inert && /سجّل دخولك لتبدأ/.test(G.text) && /للاستخدام التعليمي فقط/.test(G.text), '1 sign-in screen first, app inert ' + JSON.stringify({ on: G.on, inert: G.inert }));
  ok(await S.pg.evaluate('!document.getElementById("bwW")&&BW_INTRO===false'), '1 no welcome intro');
  // 1b. the policy pages from the screen's footer, next to the notice: Arabic, reached by Tab from the language switch (focus stays in the
  // screen: the app behind is inert), and by a tap on a phone
  const PL = ['/privacy/', '/terms/', '/refund/'], links = () => S.pg.evaluate('[...document.querySelectorAll("#acGate .acGateFt nav.acGateLinks a")].map(a=>[a.getAttribute("href"),a.textContent.trim(),Math.round(a.getBoundingClientRect().height)])');
  let LK = await links(); ok(LK.map((x) => x[0]).join() === PL.join() && LK.map((x) => x[1]).join() === 'الخصوصية,الشروط,سياسة الاسترجاع' && LK.every((x) => x[2] >= 44), '1b the sign-in screen links privacy, terms and refund in Arabic, 44 px tall ' + JSON.stringify(LK));
  await S.pg.focus('#acGate [data-acglang=en]'); const tabs = [];
  for (let i = 0; i < 3; i++) { await S.pg.keyboard.press('Tab'); tabs.push(await S.pg.evaluate('(a=>[a.getAttribute("href")||a.tagName, !!a.closest("#acGate")])(document.activeElement)')); }
  ok(tabs.map((x) => x[0]).join() === PL.join() && tabs.every((x) => x[1]) && (await gate(S.pg)).inert, '1b Tab after the language switch goes to the three links, inside the screen, the app still inert ' + JSON.stringify(tabs));
  await S.pg.screenshot({ path: `${OUT}/gate-400.png` });
  await S.pg.click('#acGate [data-acgm=new]'); ok(/أنشئ حسابك/.test((await gate(S.pg)).text), '1 switch to «create an account»');
  await S.pg.click('#acGate [data-acgm=login]');
  await S.pg.fill('#acGate input[name=email]', 's@example.com'); await S.pg.fill('#acGate input[name=password]', 'correct horse'); await S.pg.click('#acGate button[type=submit]');
  await S.pg.waitForFunction('!document.getElementById("acGate")'); G = await gate(S.pg);
  ok(!G.on && !G.inert && await S.pg.evaluate('ACCT.user.email') === 's@example.com', '1 after sign-in the screen goes and the app works');
  let L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '1 subscriber: lesson 26 opens');
  const SUBV = await S.pg.evaluate('Object.keys(PARTS).find(id=>PARTS[id].parent&&partVisible(id)&&PARTS[id].comps.length)');
  let C = await card(S.pg, SUBV); ok(!C.lock && C.comps > 0, '1 subscriber: sub-part details');
  const ctx = S.ctx; S.errs.forEach(e => ok(false, '1: ' + e));
  // 2. the same device later: no sign-in screen, not even for a moment (the device remembers); server unreachable keeps the lessons open
  S = await open('down', { ctx, allowNet: true }); G = await gate(S.pg); ok(!G.on, '2 remembered device: no sign-in screen while the server is unreachable');
  L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '2 offline subscriber keeps the lessons'); await S.pg.close();
  S = await open(U(), { ctx }); ok(!(await gate(S.pg)).on, '2 signed in: no sign-in screen'); await done(S, '2');
  // 3. a signed-in student without a subscription: the locks and the subscription page
  S = await open(U({ active: false, paidUntil: 0 }));
  L = await lesson(S.pg, 'itf', 18); ok(L.canvas && !L.lock, '3 lesson 19 free');
  L = await lesson(S.pg, 'foa', 5); ok(L.canvas && !L.lock, '3 lesson 25 free');
  L = await lesson(S.pg, 'foa', 6); ok(!L.canvas && L.lock && L.locks === 13, '3 lesson 26 locked, 13 locks in its book');
  C = await card(S.pg, 'radome'); ok(!C.lock && C.comps > 0, '3 a main part is free'); C = await card(S.pg, SUBV); ok(C.lock && C.comps === 0, '3 a sub-part is locked');
  ok(/للمشتركين/.test(await S.pg.evaluate(id => aiLocalAnswer(PARTS[id].ar).text, SUBV)), '3 offline Meyslon does not quote a locked part');
  await lesson(S.pg, 'foa', 6); await S.pg.click('#lArt .acLock [data-acplans]'); await S.pg.waitForSelector('#acPlans[open]');
  const P = await S.pg.evaluate('({rows:document.querySelectorAll("#acPlans .acPlTab tbody tr").length, price:document.querySelector("#acPlans .pro .acPlPrice b").textContent, soon:!!document.querySelector("#acPlans .acPlSoon"), faq:document.querySelectorAll("#acPlans .acPlFaq details").length, tag:!!document.querySelector("#acPlans .acPlTag")})');
  ok(P.rows === 7 && P.price === '$50' && P.soon && P.faq === 4 && P.tag, '3 subscription page: comparison, $50, «coming soon» without ZainCash, answers ' + JSON.stringify(P));
  await S.pg.screenshot({ path: `${OUT}/plans-400.png` });
  await S.pg.keyboard.press('Escape'); ok(await S.pg.evaluate('!document.getElementById("acPlans").open'), '3 Escape closes the subscription page'); await done(S, '3');
  // 4. a subscriber with 3 days left: reminder bar, days left, history; ZainCash renew
  S = await open(U({ paidUntil: Date.now() + 2.5 * 864e5 }), { pay: 'zaincash', w: 1280 });
  ok(/3 أيام/.test(await S.pg.evaluate('(document.getElementById("acBan")||{}).textContent||""')), '4 reminder: ends in 3 days');
  await S.pg.click('#acBan [data-acplans]'); await S.pg.waitForSelector('#acPlans[open] .acPlHist li');
  const P4 = await S.pg.evaluate('({state:document.querySelector("#acPlans .acPlState.on").textContent, hist:document.querySelectorAll("#acPlans .acPlHist li").length, pay:!!document.querySelector("#acPlans [data-acpay=zaincash]")})');
  ok(/باقي 3 أيام/.test(P4.state) && P4.hist === 2 && P4.pay, '4 subscription page for a subscriber ' + JSON.stringify(P4));
  await S.pg.screenshot({ path: `${OUT}/plans-1280.png` });
  await S.pg.keyboard.press('Escape'); await S.pg.click('#acBan [data-acbx]'); ok(await S.pg.evaluate('!document.getElementById("acBan")'), '4 reminder can be hidden'); await done(S, '4');
  // 5. a deployment without the account function: no sign-in screen, nothing locked
  S = await open('404', { allowNet: true }); ok(!(await gate(S.pg)).on, '5 no function: no sign-in screen'); L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '5 no function: nothing locked'); await done(S, '5');
  // 6. the Claude copy (no meta tag): a preview of the sign-in screen and the subscription page; no request to any account API, nothing unlocked
  S = await open(null, { demo: true }); const calls = []; S.pg.on('request', q => { if (/\/api\//.test(q.url())) calls.push(q.url()); });
  G = await gate(S.pg); ok(G.on && /نسخة معاينة/.test(G.text), '6 preview: the sign-in screen shows, marked as a preview');
  await S.pg.fill('#acGate input[name=email]', 'p@example.com'); await S.pg.fill('#acGate input[name=password]', 'any password'); await S.pg.click('#acGate button[type=submit]');
  await S.pg.waitForFunction('!document.getElementById("acGate")'); ok(await S.pg.evaluate('ACCT.user&&ACCT.user.email==="p@example.com"&&!localStorage.getItem("birjis-preview-user").includes("any password")'), '6 preview sign-in kept on this device, no password stored');
  L = await lesson(S.pg, 'foa', 6); ok(L.lock && !L.canvas, '6 preview: lesson 26 stays locked');
  await S.pg.click('#lArt .acLock [data-acplans]'); await S.pg.waitForSelector('#acPlans[open] [data-acpay]');
  await S.pg.click('#acPlans [data-acpay]'); await S.pg.waitForSelector('#acPlans .acMsg');
  ok(/الدفع الحقيقي/.test(await S.pg.evaluate('document.querySelector("#acPlans .acMsg").textContent')) && await S.pg.evaluate('!ACCT.user.active'), '6 preview: paying says it happens on the website, nothing unlocked');
  await S.pg.screenshot({ path: `${OUT}/preview-plans-400.png` });
  await S.pg.keyboard.press('Escape'); await S.pg.reload(); await S.pg.waitForFunction('typeof acGateSync==="function"'); await S.pg.waitForTimeout(800);
  ok(!(await gate(S.pg)).on, '6 preview: signed in once on this device, no sign-in screen after a reload'); ok(calls.length === 0, '6 preview: no account API request ' + calls.join(' ')); await done(S, '6');
  // 6b. the owner opens the Claude copy: Claude says so (user.isOwner), full permissions without any password in the page
  S = await open(null, { demo: true, owner: true }); await S.pg.waitForFunction('ACCT.owner===true', null, { timeout: 5000 });
  ok(!(await gate(S.pg)).on, '6b owner: no sign-in screen');
  L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '6b owner: lesson 26 open'); C = await card(S.pg, SUBV); ok(!C.lock && C.comps > 0, '6b owner: sub-part details open');
  await S.pg.click('#acBtn'); ok(/صلاحيات كاملة/.test(await S.pg.evaluate('document.querySelector("#acDlg .acBody").textContent')), '6b owner: the account says full permissions');
  ok(await S.pg.evaluate('!/@|AB_MAIL|email===|pw===/.test(acOwnerCheck.toString())'), '6b the owner is recognised by Claude, not by an email or password written in the page'); await done(S, '6b');
  S = await open(null, { demo: true, owner: false }); await S.pg.waitForTimeout(400); ok((await gate(S.pg)).on && await S.pg.evaluate('!ACCT.owner'), '6c a visitor who is not the owner gets the preview sign-in'); await done(S, '6c');
  // 6e. the site's owner (the one-time owner code: the server sends owner and admin): everything open, and the normal account view with
  // sign-out and the admin tools, not the Claude copy's text
  S = await open(U({ email: 'boss@example.com', active: false, paidUntil: 0, admin: true, owner: true })); ok(!(await gate(S.pg)).on, '6e site owner: no sign-in screen');
  L = await lesson(S.pg, 'foa', 6); ok(L.canvas && !L.lock, '6e site owner: lesson 26 open');
  await S.pg.click('#acBtn'); const OW = await S.pg.evaluate('(b=>({t:b.textContent, out:!!b.querySelector("[data-acout]"), adm:!!b.querySelector(".acAdmin")}))(document.querySelector("#acDlg .acBody"))');
  ok(/صاحب الموقع: صلاحيات كاملة/.test(OW.t) && !/Claude/.test(OW.t) && OW.t.includes('boss@example.com') && OW.out && OW.adm, '6e site owner: full permissions, with sign-out and the admin tools ' + JSON.stringify({ ...OW, t: OW.t.slice(0, 90) })); await done(S, '6e');
  // 6d. the language switch on the sign-in screen shows which language is on, and Arabic is one tap away
  S = await open(null); await S.pg.click('#acGate [data-acglang=en]'); await S.pg.waitForTimeout(400);
  ok(await S.pg.evaluate('IL.lang==="en"&&document.querySelector("#acGate [data-acglang=en]").getAttribute("aria-pressed")==="true"'), '6d English selected and shown as selected');
  await S.pg.click('#acGate [data-acglang=ar]'); await S.pg.waitForTimeout(400); ok(await S.pg.evaluate('IL.lang==="ar"&&localStorage.getItem("birjis-lang")!=="en"'), '6d back to Arabic in one tap'); await done(S, '6d');
  // 7. back from ZainCash: the subscription page opens with the thanks, the address is cleaned
  S = await open(U(), { q: '?paid=1', pay: 'zaincash' }); await S.pg.waitForSelector('#acPlans[open] .acMsg');
  ok(/تم الدفع/.test(await S.pg.evaluate('document.querySelector("#acPlans .acMsg").textContent')) && !/paid=/.test(await S.pg.evaluate('location.search')), '7 paid=1: thanks on the subscription page'); await done(S, '7');
  // 8. English
  S = await open(null, { en: true, w: 1280 }); G = await gate(S.pg); ok(/Sign in to start/.test(G.text) && !/[ء-ي]/.test(G.text.replace('العربية', '')), '8 English sign-in screen: ' + G.text.slice(0, 60).replace(/\s+/g, ' '));
  await S.pg.screenshot({ path: `${OUT}/gate-1280-en.png` }); await done(S, '8');
  // 9. 360 px: the sign-in screen and the subscription page fit
  S = await open(null, { w: 360 }); const gb = await S.pg.evaluate('(r=>[r.left,r.right])(document.querySelector(".acGateC").getBoundingClientRect())'); ok(gb[0] >= 0 && gb[1] <= 360, '9 sign-in screen fits 360 px ' + gb); await done(S, '9');
  S = await open(U({ active: false, paidUntil: 0 }), { w: 360 }); await S.pg.evaluate('acPlansOpen()'); await S.pg.waitForSelector('#acPlans[open]');
  const pb = await S.pg.evaluate('(r=>[r.left,r.right,document.getElementById("acPlans").scrollWidth<=document.getElementById("acPlans").clientWidth+1])(document.getElementById("acPlans").getBoundingClientRect())'); ok(pb[0] >= 0 && pb[1] <= 360 && pb[2], '9 subscription page fits 360 px ' + pb); await done(S, '9b');
  // 1c. the policy links open their pages: Enter on a focused link, and a tap on a phone (390 px, touch); the Claude copy has no such pages,
  // so its sign-in screen shows no links; in English they read Privacy, Terms, Refund policy
  for (const [how, href] of [['Enter', '/terms/'], ['tap', '/refund/'], ['tap', '/privacy/']]) {
    const ctx = how === 'tap' ? await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }) : null; S = await open(null, ctx ? { ctx } : {});
    if (how === 'Enter') { await S.pg.focus(`#acGate a[href="${href}"]`); await S.pg.keyboard.press('Enter'); } else await S.pg.tap(`#acGate a[href="${href}"]`);
    await S.pg.waitForURL((u) => u.pathname === href, { timeout: 8000 }).catch(() => {}); const at = S.pg.url().replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0];   // URL is the server's address here
    ok(at === href, `1c ${how} on «${href}» in the sign-in screen opens it (at ${at})`); S.errs = S.errs.filter((e) => !/Failed to load resource/.test(e)); await done(S, '1c ' + how); }
  S = await open(null, { demo: true, owner: false }); await S.pg.waitForTimeout(400); ok((await gate(S.pg)).on && await S.pg.evaluate('!document.querySelector("#acGate .acGateLinks")&&!document.querySelector("#acGate a[href^=\'/\']")'), '1c the Claude copy: the sign-in screen links no site page'); await done(S, '1c demo');
  S = await open(null, { en: true }); const LE = await S.pg.evaluate('[...document.querySelectorAll("#acGate .acGateLinks a")].map(a=>a.getAttribute("href")+" "+a.textContent.trim())');
  ok(LE.join() === '/privacy/ Privacy,/terms/ Terms,/refund/ Refund policy' && await S.pg.evaluate('document.querySelector("#acGate .acGateLinks").getAttribute("aria-label")') === 'Policies', '1c English: ' + JSON.stringify(LE)); await done(S, '1c en');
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
