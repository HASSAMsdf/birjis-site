// dist/claude/ (tools/pages/review_book.mjs): the owner's full copy, opened as a Claude artifact shows it: inside a sandboxed
// frame, under a content security policy that lets the page load its own files and nothing else (three.js and the fonts are files of this copy: when they
// came from outside and did not arrive, the first thing a visitor saw was the «العرض ثلاثي الأبعاد غير متاح الآن» card). Home's card opens
// flight.html; there the subscriber's screens are open with their texts and no server: the ladder, a briefing, the cockpit (a switch
// moved by a real click), a free flight that flies; the way back opens the app's Cessna cockpit; every link of every page exists.
// Real paid texts are on these pages, so this test prints none of them and its pictures are for the owner only.
// Not in check.sh: dist/claude is built by hand.   usage: node tests/claude_copy_test.js [--shots DIR]
const http = require('http'), fs = require('fs'), path = require('path'); let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const ROOT = path.dirname(__dirname), DIR = path.join(ROOT, 'dist/claude');
const si = process.argv.indexOf('--shots'), SHOTS = si > 0 ? path.resolve(process.argv[si + 1]) : ''; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; form-action 'none'";
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock';
const ck = require('./lib/ck_drive.cjs'), CJ = JSON.parse(fs.readFileSync(ROOT + '/data/cockpit-controls.json', 'utf8')), CONTROLS = Array.isArray(CJ) ? CJ : CJ.controls;
const fails = [], oks = []; const ok = (c, m) => { (c ? oks : fails).push(m); console.log((c ? 'ok   ' : 'FAIL ') + m); };
const FILES = ['index.html', 'c172.html', 'lessons.html', 'flight.html'];
// the heavy scripts of index.html, each named with a mark of its contents (review_book.mjs splitPage): inside the page they made it too big to be reviewed
const JS = ['three', 'data', 'app', 'lessons'];
(async () => {
  for (const f of FILES) if (!fs.existsSync(path.join(DIR, f))) { console.log(`FAIL dist/claude/${f} missing: run node tools/pages/review_book.mjs`); process.exit(1); }
  // ---- the files
  const T = Object.fromEntries(FILES.map((f) => [f, fs.readFileSync(path.join(DIR, f), 'utf8')]));
  const all = fs.readdirSync(DIR), js = JS.map((n) => all.find((f) => new RegExp(`^${n}\\.[0-9a-f]{10}\\.js$`).test(f)) || n + ' missing'); for (const f of js) T[f] = all.includes(f) ? fs.readFileSync(path.join(DIR, f), 'utf8') : '';
  ok(all.slice().sort().join() === [...FILES, ...js].sort().join(), `dist/claude holds its four pages and the four scripts of index.html only`);
  ok([...T['index.html'].matchAll(/<script src="([^"]+)" onerror="birjisMiss=1"><\/script>/g)].map((m) => m[1]).join() === js.join() && js.every((f) => require('crypto').createHash('sha256').update(T[f]).digest('hex').slice(0, 10) === f.split('.')[1]), 'index.html asks for its four scripts in their order, and each name is the mark of its contents');
  for (const f of js) { const mb = Buffer.byteLength(T[f]) / 1e6; ok(mb > 0.4 && mb < 9, `${f}: ${mb.toFixed(2)} MB (under 9: a file of 9.8 MB could not be reviewed)`); ok(!/[\w.+-]+@(gmail|hotmail|outlook|yahoo)\.\w+|BRJ-(?!XXXXX)[A-Z0-9]{5}-|sk-ant-|SESSION_SECRET\s*=/.test(T[f].replace(/^const AB_PHONE=.*$/m, '')), `${f}: no private address, voucher code or key`); }
  for (const f of FILES) {
    const mb = Buffer.byteLength(T[f]) / 1e6; ok(mb < (f === 'index.html' ? 1.5 : 9) && T[f].startsWith('<!doctype html>\n<html lang="ar" dir="rtl">'), `${f}: a whole page, ${mb.toFixed(2)} MB (limit ${f === 'index.html' ? 1.5 : 9})`);
    const markup = T[f].replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<style>[\s\S]*?<\/style>/g, '');
    const local = [...markup.matchAll(/\bhref="([^"]*)"/g)].map((m) => m[1]).filter((h) => !/^(https?:|data:|#|mailto:)/.test(h));
    const bad = [...new Set(local.filter((h) => !FILES.includes(h.split(/[#?]/)[0])))]; ok(!bad.length, `${f}: its ${local.length} links to pages stay in this copy ${bad.slice(0, 5).join(' ')}`);
    // the app's own «منو بيرجس؟» section has the owner's contact line, by their choice (src/js/098); nothing else may hold an address, and
    // BRJ-XXXXX is the account page's placeholder
    const text = f === 'index.html' ? T[f].replace(/^const AB_PHONE=.*$/m, '') : T[f];
    ok(!/[\w.+-]+@(gmail|hotmail|outlook|yahoo)\.\w+|BRJ-(?!XXXXX)[A-Z0-9]{5}-|sk-ant-|SESSION_SECRET\s*=/.test(text), `${f}: no private address, voucher code or key`);
  }
  for (const f of FILES) ok(!/نسخة خاصة للمالك|نسخة المراجعة<\/small>/.test(T[f]), `${f}: does not call itself a private or a review copy`);
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1);
    if (p === 'viewer') { const to = new URL(q.url, 'http://x').searchParams.get('to'); r.writeHead(200, { 'content-type': 'text/html' }); return r.end(`<!doctype html><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style><iframe id="f" sandbox="${SANDBOX}" allow="fullscreen" src="/${to}"></iframe>`); }
    if (T[p] == null) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': js.includes(p) ? 'text/javascript' : 'text/html; charset=utf-8', 'content-security-policy': CSP }); r.end(T[p]); });
  await new Promise((d) => srv.listen(0, '127.0.0.1', d)); const URL0 = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // ---- the page arrives cut, or its script stops: the card with its two buttons; both open the app again and keep the visitor's data
  { const page = T['index.html'], [three, data, app, texts] = js, up = T[app].indexOf(';window.birjisUp=1;'); ok(up > 0 && !js.concat('index.html').some((f) => /cdnjs\.cloudflare|fonts\.googleapis/.test(T[f])), 'index.html: three.js and the fonts come from this copy, and its script says that it started');
    for (const [name, file, html, btn] of [['cut', 'index.html', page.slice(0, page.length >> 1), 'clear'], ['stopped', app, T[app].slice(0, up) + ';throw new Error("probe")' + T[app].slice(up), 'reload'], ['with half of its script', app, T[app].slice(0, T[app].length >> 1), 'reload'], ...[three, data, app, texts].map((f) => [`without ${f.split('.')[0]}.js`, f, null, 'reload'])]) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), pg = await ctx.newPage(), f = () => pg.frames().find((x) => x !== pg.mainFrame()), whole = T[file]; T[file] = html;
      await pg.goto(`${URL0}/viewer?to=index.html`); await f().waitForSelector('#bjRescue', { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(300);
      const c = await f().evaluate(() => { const e = document.getElementById('bjRescue'); localStorage.setItem('birjis-v2-progress', 'kept'); return e && { h: e.querySelector('h1').textContent, b: [...e.querySelectorAll('.bjrB button')].map((x) => { const r = x.getBoundingClientRect(); return [x.textContent, r.height >= 44 && r.left >= 0 && r.right <= innerWidth]; }) }; });
      ok(c && c.h === 'لم يكتمل فتح بيرجس' && c.b.map((x) => x[0]).join('|') === 'إعادة التحميل|مسح النسخة المحفوظة' && c.b.every((x) => x[1]), `index.html ${name}: the error card with its two buttons ${JSON.stringify(c)}`); if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `390-error-${name.replace(/\W+/g, '-')}.png`) });
      T[file] = whole; await f().click(`[data-rescue=${btn}]`); let up1 = false; for (let i = 0; i < 100 && !up1; i++) { await pg.waitForTimeout(200); up1 = await f()?.evaluate('window.birjisUp===1&&!document.getElementById("bjRescue")').catch(() => false); }
      ok(up1 && await f().evaluate("localStorage.getItem('birjis-v2-progress')") === 'kept', `index.html ${name}: «${btn}» opens the app, the saved progress stays`); await ctx.close(); } }
  for (const [w, h, touch] of [[1280, 800, false], [844, 390, true]]) {
    const at = `${w}x${h}`, ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), pg = await ctx.newPage(), errs = [], net = [];
    pg.on('pageerror', (e) => errs.push('page error: ' + String(e).slice(0, 200)));
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
    pg.on('request', (q) => { const u = q.url(); if (/^https?:/.test(u) && !u.startsWith(URL0 + '/') ? true : /\/api\//.test(u)) net.push(u); });
    await pg.route(/cdnjs|fonts\.(googleapis|gstatic)/, (r) => r.abort());
    await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    // (the message left out above is the browser's own, for a page in a frame that moves the focus before the first touch; the page goes on)
    const fr = () => pg.frame({ url: (u) => !u.pathname.startsWith('/viewer') && u.href.startsWith(URL0) }), file = () => new URL(fr().url()).pathname.slice(1);
    const shot = async (n) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${n}-${at}.png`) }); };
    const press = async (loc) => { await loc.scrollIntoViewIfNeeded(); touch ? await loc.tap() : await loc.click(); };
    const until = async (fn, arg, ms = 60000) => { const t0 = Date.now(); for (;;) { try { const v = await fr().evaluate(fn, arg); if (v) return v; } catch {} if (Date.now() - t0 > ms) return null; await pg.waitForTimeout(150); } };
    // ---- Home: the card, then the game
    await pg.goto(`${URL0}/viewer?to=index.html`);
    ok(await until(() => typeof setTab === 'function' && document.readyState === 'complete'), `${at} the app starts in the frame`);
    await pg.waitForTimeout(1500);
    const open = await fr().evaluate(() => { const need = (k, l) => l.filter((x) => acLocked(k, ...x)).length; return { gate: !!document.querySelector('#acGate'), inert: document.querySelectorAll('body > [inert]').length, on: document.documentElement.classList.contains('acGateOn'),
      lessons: need('lesson', Object.keys(LESSONS).flatMap((b) => LESSONS[b].map((_, i) => [b, i]))), parts: need('part', Object.keys(PARTS).map((p) => [p])), cockpit: need('cockpit', [['quiz'], ['checklist'], ['sim'], ['failures']]), n: Object.values(LESSONS).reduce((a, l) => a + l.length, 0) }; });
    ok(!open.gate && !open.inert && !open.on && !open.lessons && !open.parts && !open.cockpit, `${at} the app opens at once: no sign-in screen, none of its ${open.n} lessons, parts or cockpit modes locked ${JSON.stringify(open)}`);
    await shot('1-first');
    await fr().evaluate(() => setTab('home')); await pg.waitForTimeout(700); await shot('1-home');
    const home = await fr().evaluate(() => { const c = document.querySelector('#tp [data-game], [data-game]'), a = c && c.querySelector('a[href="flight.html"]'); return { n: document.querySelectorAll('[data-game]').length, href: a && a.getAttribute('href'), boxes: c ? c.querySelectorAll('.gmBox').length : 0, ac: S.ac + '/' + [...document.querySelectorAll('.top .seg button[aria-pressed="true"]')].map((b) => b.textContent.replace(/\D/g, '')).join(), bar: !!document.querySelector('#gmNav[href="flight.html"]'), over: document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('[role=dialog],dialog')?.id || '' }; });
    ok(home.n === 1 && home.href === 'flight.html' && home.boxes === 2 && home.bar && home.ac === 'c172/172', `${at} Home has one card to the game (${JSON.stringify(home)})`);
    const other = await fr().evaluate(() => { const r = {}; for (const [ac, t] of [['c172', 'fly'], ['c172', 'ckpt'], ['b737', 'fly'], ['b737', 'ckpt']]) { setAc(ac); setTab(t); r[ac + t] = document.querySelectorAll('[data-game]').length; } setTab('home'); return r; });
    ok(JSON.stringify(other) === '{"c172fly":1,"c172ckpt":1,"b737fly":1,"b737ckpt":1}', `${at} the card is over the Cockpit and Flight tabs whatever the aircraft ${JSON.stringify(other)}`);
    await fr().evaluate(() => document.querySelector('[data-game] a[href="flight.html"]').click());
    // ---- the game: a subscriber's screens with no server
    ok(await until(() => !!(window.__flight && window.__sim && window.__flight.paid)) && file() === 'flight.html', `${at} the card opens flight.html, open as for a subscriber`);
    ok(await until(() => document.querySelectorAll('[data-fly]').length === 7 && !document.querySelector('.locked')), `${at} the start screen: seven free starts, no lock`);
    await shot('2-start');
    await press(fr().locator('a[href="#missions"][data-nav]').first());
    const lad = await until(() => { const n = document.querySelectorAll('.fl-mis').length; return n > 5 && { n, sub: document.querySelector('.fl-start').dataset.sub }; });
    ok(lad && lad.sub === 'missions', `${at} the ladder shows ${lad && lad.n} missions`); await shot('3-missions');
    await press(fr().locator('a.fl-mis[href]').first());
    const words = JSON.parse(fs.readFileSync(ROOT + '/content/c172/cockpit-modes.json', 'utf8')).flight_game, probe = []; (function dig(o) { if (typeof o === 'string') { if (/[\u0600-\u06ff]/.test(o) && !/\{/.test(o) && o.length > 40) probe.push(o); } else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => { if (!/_en$/.test(k)) dig(v); }); })(words);
    const brief = await until((list) => { const t = document.querySelector('.fl-start[data-sub="brief"]')?.textContent || ''; const n = list.filter((x) => t.includes(x)).length; return n && { n }; }, probe);
    ok(brief, `${at} the first mission's briefing shows the subscriber's own words (${brief ? brief.n : 0} of the texts on it)`); await shot('4-briefing');
    // ---- the cockpit: a switch by a real click
    await fr().evaluate(() => { location.hash = ''; }); await pg.waitForTimeout(500);
    await press(fr().locator('[data-enter]'));
    ok(await until(() => window.__flight.ready && (typeof window.__flight.ready === 'function' ? window.__flight.ready() : true) && document.querySelector('.fl-stage canvas'), null, 90000), `${at} the live cockpit opens`);
    await pg.waitForTimeout(2500);
    const F = fr(), drv = { evaluate: (f, x) => F.evaluate(f, x), click: (q) => F.click(q), locator: (q) => F.locator(q), waitForFunction: (f, x, o) => F.waitForFunction(f, x, o), waitForTimeout: (n) => pg.waitForTimeout(n), keyboard: pg.keyboard, mouse: pg.mouse, touchscreen: pg.touchscreen };   // the frame fills the viewer, so its points are the page's
    await shot('5-cockpit');
    const bat = CONTROLS.find((c) => c.id === 'master_bat'), t = await ck.findTarget(drv, bat), s0 = await ck.sw(drv, bat.state_key);
    if (t) { await ck.tap(drv, { touch }, t); if (await ck.sw(drv, bat.state_key) === s0) { await ck.throughChooser(drv, bat); const tile = await ck.tileOf(drv, bat); if (tile) await tile.click(); else { const o = F.locator(`.fl-sheet .fl-sec[data-id="master_bat"] button:not([aria-pressed="true"])`); if (await o.count()) await o.first().click(); } } await pg.waitForTimeout(1500); }
    const s1 = await ck.sw(drv, bat.state_key); ok(t && s0 !== null && s1 !== s0, `${at} a real ${touch ? 'tap' : 'click'} moves the battery master switch (${s0} → ${s1})`); await ck.closeAll(drv); await shot('6-switch');
    await fr().evaluate(() => history.back()); await until(() => document.querySelector('.fl-start'));
    // ---- a free flight: in the air, the time runs, the page flies
    await press(fr().locator('[data-fly]').nth(await fr().evaluate(() => { const l = [...document.querySelectorAll('[data-fly]')]; const i = l.findIndex((x) => /air|cruise|final|downwind/.test(x.dataset.fly)); return i < 0 ? l.length - 1 : i; })));
    const fl0 = await until(() => { try { const s = window.__sim.state(); return document.querySelector('.fl-stage canvas') && s && s.t > 0 && { t: s.t }; } catch { return null; } }, null, 90000);
    await pg.waitForTimeout(4000); const fl1 = await fr().evaluate(() => { const s = window.__sim.state(); return { t: s.t, keys: Object.keys(s).slice(0, 12), alt: s.alt_ft ?? s.alt ?? null }; });
    ok(fl0 && fl1.t - fl0.t > 0.5, `${at} free flight runs in the frame (${fl0 && (fl1.t - fl0.t).toFixed(1)} s flown in 4 s on this software-drawn host)`); await shot('7-flight');
    await fr().evaluate(() => history.back()); await until(() => document.querySelector('.fl-start'));
    // ---- back to the app: its Cessna cockpit
    await fr().evaluate(() => { const a = document.querySelector('.fl-start a[href="index.html#c172-cockpit"]'); a.click(); });
    const back = await until(() => typeof S === 'object' && S.ac === 'c172' && S.tab === 'ckpt' && { card: document.querySelectorAll('[data-game]').length });
    ok(back && back.card === 1 && file() === 'index.html', `${at} «القمرة المسطّحة» opens the app's Cessna cockpit`); await shot('8-app-cockpit');
    // ---- the other two pages
    for (const [f, sel] of [['c172.html', '#v3d canvas'], ['lessons.html', '.rv-list a']]) { await pg.goto(`${URL0}/viewer?to=${f}`); ok(await until((q) => document.querySelector(q), sel) && await fr().evaluate(() => !!document.querySelector('a[href="flight.html"]')), `${at} ${f} opens, with the way to the game`); if (f === 'c172.html') await pg.waitForTimeout(1500); await shot(`9-${f.slice(0, -5)}`); }
    const out = net;
    ok(!out.length, `${at} nothing asked from another host or a server ${out.slice(0, 3).join(' ')}`);
    ok(!errs.length, `${at} no console error ${[...new Set(errs)].slice(0, 5).join(' | ')}`);
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(fails.length ? `CLAUDE COPY FAILED: ${fails.length}` : `CLAUDE COPY OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})();
