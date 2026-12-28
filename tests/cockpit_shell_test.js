// The Cessna's one 3D cockpit inside the app (src/js/186t-x_c172_cockpit3d.js, docs/cockpit-unify-contract.md): the app's side of it, with
// tests/lib/ck_stub.html in place of the heavy page, on dist/claude (under the viewer's rule: a frame may show a blob, not an address) and on
// dist/site (the site's own headers, signed in and not). Every way in ends in the one frame with the right route; the frame is never made
// again; leaving, back, theme, language, a phone on its side; nothing of the app over it; the old flat cockpit and flight only with ?flat=1.
//   node tests/cockpit_shell_test.js [claude|site|places] [--shots DIR]      after npm run build and node tools/pages/review_book.mjs
//   places: only what the app does about where the student is (the lock card, an account change, the sign-in screen, back to the lesson)
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const fs = require('fs'), path = require('path'), http = require('http'), { pathToFileURL } = require('url'), ROOT = path.join(__dirname, '..'), A = process.argv.slice(2), SI = A.indexOf('--shots'), OUT = SI >= 0 ? path.resolve(A[SI + 1]) : '';
const ONLY = ['claude', 'site', 'places'].includes(A[0]) ? A[0] : '', STUB = fs.readFileSync(path.join(__dirname, 'lib/ck_stub.html'), 'utf8');
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const SIZES = { phone: [390, 844, true], ipad: [1180, 820, true], desk: [1440, 900, false] };
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('  FAIL ' + m); } return !!c; };
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };

// dist/claude as a plain folder; the stub in place of flight.html, unless the test asks for the real page or a dead one
async function claudeServer() {
  const s = { hits: [], flight: 'stub' }, srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, 'dist/claude', p === '/' ? 'index.html' : p); s.hits.push(q.url);
    const h = { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'content-security-policy': 'frame-src blob: data:' };
    if (p === '/flight.html' && s.flight !== 'real') { if (s.flight === 'dead') { r.writeHead(503, h); return r.end('x'); } r.writeHead(200, h); return r.end(STUB); }
    if (!fs.existsSync(f)) { r.writeHead(404, h); return r.end(''); } r.writeHead(200, h); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o)); s.url = `http://127.0.0.1:${srv.address().port}/`; s.close = () => { srv.closeAllConnections?.(); srv.close(); }; return s;
}
async function page(b, size, { init } = {}) {
  const [w, h, touch] = Array.isArray(size) ? size : SIZES[size], ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push('error: ' + String(e.stack || e).slice(0, 300))); pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  if (init) await pg.addInitScript(init); pg.errs = errs; pg.end = () => ctx.close(); return pg;
}
const UP = 'typeof setTab==="function"&&typeof CK3==="object"&&!document.documentElement.classList.contains("boot")&&document.readyState==="complete"';
const up = (pg) => pg.waitForFunction(UP, null, { timeout: 60000 });
// the frame is up and has heard the last call; what the app and the page inside say
const inFrame = async (pg, what) => { const r = await pg.waitForFunction(() => CK3.on && CK3.api && CK3.api.log && CK3.api.log.some((x) => x[0] === 'show') && CK3.api.state().on, null, { timeout: 15000 }).then(() => true, () => false); if (!r) ok(false, `${what}: the cockpit did not open`); await pg.waitForTimeout(80); return r; };
const look = (pg) => pg.evaluate(() => { const s = CK3.api && CK3.api.log.filter((x) => x[0] === 'show').pop(), f = document.querySelectorAll('#ckLive iframe'), fly = document.getElementById('fly');
  if (window.__fr0 === undefined) { window.__fr0 = f[0]; window.__cw0 = f[0] && f[0].contentWindow; window.__born = window.__cw0 && window.__cw0.__stub.born; }
  return { r: s && s[1], tab: S.tab, ac: S.ac, hash: location.hash, frames: f.length, same: f[0] === window.__fr0 && f[0].contentWindow === window.__cw0 && f[0].contentWindow.__stub.born === window.__born, vis: getComputedStyle(CK3.el).visibility, tp: document.getElementById('tp').children.length, fly: !!(fly && !fly.hidden), flying: !!(typeof FLY !== 'undefined' && FLY.on), flat: !!document.querySelector('#ck7Host') }; });
const same = (a, b) => { const k = (o) => JSON.stringify(Object.fromEntries(Object.entries(o || {}).sort(([x], [y]) => (x < y ? -1 : 1)))); return k(a) === k(b); };
// one way in: from Home, do it, and see where it ends
async function way(pg, at, name, go, route, hash, tab, from = 'home') {
  await pg.evaluate((t) => { if (CK3.on || S.tab !== t) setTab(t); }, from); await pg.waitForTimeout(120); await go(); if (!(await inFrame(pg, `${at} ${name}`))) return;
  const s = await look(pg); ok(same(s.r, route) && s.hash === hash && s.tab === tab, `${at} ${name}: ${JSON.stringify(s.r)} ${s.hash} ${s.tab}, not ${JSON.stringify(route)} ${hash} ${tab}`);
  ok(s.frames === 1 && s.same && s.vis === 'visible' && s.tp === 0 && !s.fly && !s.flying && !s.flat && s.ac === 'c172', `${at} ${name}: one frame, the same one, nothing old: ${JSON.stringify(s)}`);
}
// a grid of points over the frame: whatever is on top there is the frame itself (or its host, at the rounded corners)
const over = (pg) => pg.evaluate(() => { const r = CK3.el.getBoundingClientRect(), out = []; for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) { const x = r.left + 3 + (r.width - 6) * i / 14, y = r.top + 3 + (r.height - 6) * j / 14, e = document.elementFromPoint(x, y); if (!CK3.el.contains(e)) out.push(`${Math.round(x)},${Math.round(y)}:${e ? e.id || e.className || e.tagName : 'none'}`); } return out; });

async function claude(b) {
  const s = await claudeServer();
  for (const z of Object.keys(SIZES)) {
    const pg = await page(b, z), at = `claude ${z}`, asked = () => s.hits.filter((u) => u.startsWith('/flight.html')).length; s.hits.length = 0;
    await pg.goto(s.url); await up(pg); await pg.waitForTimeout(700);
    // Home: one card in the app's own style, one button in the navigation, no box, no way to flight.html, and nothing of the cockpit loaded
    const h = await pg.evaluate(() => { const c = document.querySelector('.ck3Home'), r = c && c.getBoundingClientRect(), t = [...document.querySelectorAll('#uiNav .tg')], b = c && [...c.querySelectorAll('button')].map((x) => [x.textContent.trim(), Math.round(x.getBoundingClientRect().height)]);
      return { cards: document.querySelectorAll('.ck3Home').length, box: document.querySelectorAll('[data-game],.gmCard,.gmBox,#gmNav').length, links: document.querySelectorAll('a[href*="flight.html"]').length, nav: t.map((x) => x.textContent.trim()), line: new Set(t.map((x) => Math.round(innerWidth > 1000 ? x.getBoundingClientRect().left : x.getBoundingClientRect().top))).size, cut: t.filter((x) => x.scrollWidth > x.clientWidth + 1).length, small: t.filter((x) => { const q = x.getBoundingClientRect(); return q.width < 44 || q.height < 44; }).length, b, h: r && Math.round(r.height), first: c && !!c.previousElementSibling && !c.previousElementSibling.matches('.uiHero'), pic: !!(c && c.querySelector('img') && c.querySelector('img').naturalWidth), sw: document.documentElement.scrollWidth - innerWidth }; });
    ok(h.cards === 1 && !h.box && !h.links && h.pic && h.first && h.h < 460, `${at} Home has one ordinary card and no box: ${JSON.stringify(h)}`);
    ok(JSON.stringify(h.b.map((x) => x[0])) === '["استكشف القمرة","طيّر"]' && h.b.every((x) => x[1] >= 44), `${at} the card's two buttons: ${JSON.stringify(h.b)}`);
    ok(h.nav.length === 6 && h.nav.filter((x) => x === 'القمرة').length === 1 && h.line === 1 && !h.cut && !h.small && h.sw <= 0, `${at} the navigation has one «القمرة»: ${JSON.stringify(h)}`);
    ok(asked() === 0, `${at} the cockpit's page is not asked for before the first visit (${asked()})`);
    if (OUT) await pg.screenshot({ path: `${OUT}/claude-${z}-home.png` });

    // every way in
    const press = (q) => () => pg.evaluate((x) => { const e = [...document.querySelectorAll(x)].find((k) => k.getClientRects().length) || document.querySelector(x); if (!e) throw new Error('no ' + x); e.click(); }, q), E = (f, a) => () => pg.evaluate(f, a);
    await way(pg, at, 'navigation «القمرة»', () => pg.click('#g-ck'), { view: 'explore' }, '#c172-cockpit', 'ckpt');
    ok(asked() === 1, `${at} the page is asked for once (${asked()})`);
    const g = await pg.evaluate(() => { const q = (x) => { const e = document.querySelector(x), r = e && e.getBoundingClientRect(); return r && [r.left, r.top, r.right, r.bottom].map(Math.round); }; return { ck: q('#ckLive'), nav: q('#uiNav'), tabs: q('#tabs'), top: q('.top'), W: innerWidth, H: innerHeight, sy: scrollY, lock: getComputedStyle(document.documentElement).overflowY, foc: document.activeElement === CK3.fr, cur: document.querySelector('#uiNav [aria-current]').id, title: CK3.fr.title, allow: CK3.fr.allow, src: CK3.fr.src.slice(0, 5) }; });
    ok(g.src === 'blob:' && g.title && /autoplay/.test(g.allow) && /gamepad/.test(g.allow), `${at} the frame: ${JSON.stringify(g)}`);
    const over0 = g.tabs[3] || g.top[3];   // an upright phone gives the sections' row to the scene: the header is over it then
    ok(!!g.tabs[3] === (z !== 'phone') && g.ck[1] >= over0 && g.ck[1] - over0 <= 16 && (z === 'phone' ? g.ck[0] === 0 && g.ck[2] === g.W && g.ck[3] === g.nav[1] : g.ck[0] >= 0 && g.ck[2] <= g.nav[0] && g.nav[0] - g.ck[2] <= 16 && g.ck[3] <= g.H && g.H - g.ck[3] <= 16), `${at} it fills the space between the app's bars: ${JSON.stringify(g)}`);
    ok(g.lock === 'hidden' && g.sy === 0 && g.foc && g.cur === 'g-ck', `${at} the page under it does not scroll, the keyboard is in it, the navigation says where: ${JSON.stringify(g)}`);
    const o = await over(pg); ok(!o.length, `${at} something of the app is over the cockpit: ${o.slice(0, 5).join(' ')}`);
    if (OUT) await pg.screenshot({ path: `${OUT}/claude-${z}-cockpit.png` });
    await way(pg, at, 'tab «طيران»', async () => { await pg.click('#t-fly'); }, { view: 'fly' }, '#c172-fly', 'fly', 'amm');
    await way(pg, at, 'tab «قمرة القيادة»', async () => { await pg.click('#t-ckpt'); }, { view: 'explore' }, '#c172-cockpit', 'ckpt', 'amm');
    await way(pg, at, 'card «استكشف القمرة»', press('[data-ck3="explore"]'), { view: 'explore' }, '#c172-cockpit', 'ckpt');
    await way(pg, at, 'card «طيّر»', press('[data-ck3="fly"]'), { view: 'fly' }, '#c172-fly', 'fly');
    await way(pg, at, 'navigation after a flight: as it was left', () => pg.click('#g-ck'), { view: 'fly' }, '#c172-fly', 'fly');
    const uih = await pg.evaluate(() => { setTab('home'); return ['go:ckpt', 'go:fly'].map((k) => document.querySelectorAll(`[data-uih="${k}"]`).length); }); ok(uih[0] >= 1 && uih[1] >= 1, `${at} Home's own tiles are there: ${uih}`);
    for (let i = 0; i < uih[0]; i++) await way(pg, at, `Home tile go:ckpt ${i + 1}`, E((i) => document.querySelectorAll('[data-uih="go:ckpt"]')[i].click(), i), { view: 'explore' }, '#c172-cockpit', 'ckpt');
    for (let i = 0; i < uih[1]; i++) await way(pg, at, `Home tile go:fly ${i + 1}`, E((i) => document.querySelectorAll('[data-uih="go:fly"]')[i].click(), i), { view: 'fly' }, '#c172-fly', 'fly');
    // the old flight's four scenarios, from its start button's own functions
    for (const f of ['flyStart', 'flyStartSoft']) for (const [scn, r, hash] of [['takeoff', { view: 'fly', start: 'lineup' }, '#c172-fly-lineup'], ['approach', { view: 'fly', start: 'final' }, '#c172-fly-final'], ['cruise', { view: 'fly', start: 'cruise' }, '#c172-fly-cruise'], ['engineout', { view: 'fly', mission: 'm6_efato' }, '#c172-mission-m6_efato']])
      await way(pg, at, `${f} ${scn}`, E(([f, scn]) => { FLY.opts.ac = 'c172'; FLY.opts.scn = scn; (f === 'flyStart' ? flyStart : flyStartSoft)(); }, [f, scn]), r, hash, 'fly');
    await way(pg, at, 'c7Cockpit(hl, panel)', E(() => c7Cockpit('airspeed_tape,attitude_ball', 'nxi')), { view: 'explore', hl: ['airspeed_tape', 'attitude_ball'] }, '#c172-cockpit', 'ckpt');
    // a lesson's own link, on a lesson whose link names the round dials
    await way(pg, at, 'a lesson\'s «اعرض في القمرة»', async () => { await pg.evaluate(() => c7OpenLesson('E025')); await pg.waitForSelector('#tp a[data-c7hl]', { timeout: 20000 }).catch(() => {}); await pg.evaluate(() => { const a = [...document.querySelectorAll('#tp a[data-c7hl]')].find((x) => x.dataset.c7panel === 'classic'); window.__hl = a.dataset.c7hl; a.click(); }); },
      { view: 'explore', panel: 'classic', hl: lessonHl('E025', 'classic') }, '#c172-cockpit', 'ckpt');
    ok(await pg.evaluate(() => { ck3Exit(); return true; }) && await pg.waitForFunction('!CK3.on&&S.tab==="learn"', null, { timeout: 5000 }).then(() => true, () => false), `${at} the way out goes back to the lesson`);
    for (const [k, r, tab] of [['#c172-scenarios', { screen: 'scenarios' }, 'ckpt'], ['#c172-logbook', { screen: 'logbook' }, 'ckpt'], ['#c172-missions', { screen: 'missions' }, 'ckpt'], ['#c172-fly-final', { view: 'fly', start: 'final' }, 'fly'], ['#c172-mission-m3_takeoff', { view: 'fly', mission: 'm3_takeoff' }, 'fly']])
      await way(pg, at, `an address typed in the open app ${k}`, async () => { await pg.evaluate(() => { CK3.view = 'explore'; }); await pg.evaluate((k) => { location.hash = k; }, k); }, r, k, tab);

    // leaving: the frame is told to stop and only hidden; the other sections and the app's 3D view work; back closes it to the tab before
    await pg.evaluate(() => ck3Open({ view: 'explore' })); await inFrame(pg, at);
    for (const t of ['parts', 'learn', 'amm', 'home']) {
      await pg.evaluate(() => { ck3Open({ view: 'explore' }); }); await pg.waitForTimeout(120); await pg.evaluate((t) => setTab(t), t); await pg.waitForTimeout(250);
      const x = await pg.evaluate(() => ({ on: CK3.on, last: CK3.api.log[CK3.api.log.length - 1][0], vis: getComputedStyle(CK3.el).visibility, h: Math.round(CK3.fr.getBoundingClientRect().height), tp: document.getElementById('tp').children.length, cls: document.documentElement.classList.contains('ckOn'), hash: location.hash, gl: document.querySelector('#view canvas').width, view: document.getElementById('view').clientWidth, cur: document.querySelector('#uiNav [aria-current]') && document.querySelector('#uiNav [aria-current]').id }));
      ok(!x.on && x.last === 'hide' && x.vis === 'hidden' && x.h > 200 && x.tp > 0 && !x.cls && !/c172/.test(x.hash) && x.cur && x.cur !== 'g-ck', `${at} to «${t}»: put away, not taken away: ${JSON.stringify(x)}`);
      if (t === 'parts') { await pg.waitForFunction(() => document.querySelector('#view canvas').width > 100, null, { timeout: 8000 }).catch(() => {}); ok(await pg.evaluate(() => document.querySelector('#view canvas').width > 100), `${at} the app's own 3D view is back at its size`); await pg.evaluate(() => ck3Open({ view: 'explore' })); await pg.waitForTimeout(150); ok(await pg.evaluate(() => document.querySelector('#view canvas').width <= 1), `${at} the app's 3D view gives its picture's memory back meanwhile`); await pg.evaluate(() => setTab('parts')); await pg.waitForTimeout(150); }
    }
    await pg.evaluate(() => setTab('gloss')); await pg.waitForTimeout(200); await pg.evaluate(() => scrollTo(0, 260)); const y = await pg.evaluate(() => scrollY), len = await pg.evaluate(() => history.length);
    await pg.click('#g-ck'); await inFrame(pg, at); await pg.goBack(); await pg.waitForTimeout(500);
    let k = await pg.evaluate(() => ({ on: CK3.on, tab: S.tab, y: scrollY, hash: location.hash })); ok(!k.on && k.tab === 'gloss' && !k.hash && Math.abs(k.y - y) < 3, `${at} the browser's back closes it to the tab before, where the reader was: ${JSON.stringify(k)}, y ${y}`);
    await pg.goForward(); await inFrame(pg, `${at} forward`); ok(await pg.evaluate(() => CK3.on && location.hash.startsWith('#c172-')), `${at} forward opens it again`);
    for (const t of ['learn', 'gloss']) { await pg.evaluate((t) => setTab(t), t); await pg.waitForTimeout(150); await pg.evaluate(() => ck3Open({})); await pg.waitForTimeout(150); } await pg.evaluate(() => setTab('home')); await pg.waitForTimeout(300);
    const l2 = await pg.evaluate(() => history.length); ok(l2 <= len + 1, `${at} the history does not grow with every visit (${len} → ${l2})`);

    // what the frame says: its switch marks the tab without a new frame, «رجوع», links to other pages
    await pg.evaluate(() => { setTab('gloss'); ck3Open({ view: 'explore' }); }); await inFrame(pg, at); const fr = pg.frames().find((f) => f.parentFrame() === pg.mainFrame());
    await fr.click('[data-v="fly"]'); await pg.waitForTimeout(150); k = await look(pg); ok(k.tab === 'fly' && k.hash === '#c172-fly' && k.same && await pg.evaluate(() => document.getElementById('t-fly').getAttribute('aria-selected') === 'true'), `${at} the switch inside marks the app's tab: ${JSON.stringify(k)}`);
    await fr.click('[data-v="check"]'); await pg.waitForTimeout(150); ok((await look(pg)).tab === 'ckpt', `${at} the checklist belongs to the Cockpit tab`);
    await fr.click('[data-x="exit"]'); await pg.waitForFunction('!CK3.on', null, { timeout: 4000 }).catch(() => {}); k = await pg.evaluate(() => ({ on: CK3.on, tab: S.tab, hash: location.hash })); ok(!k.on && k.tab === 'gloss' && !k.hash, `${at} «رجوع» inside leaves to the tab before: ${JSON.stringify(k)}`);
    await pg.evaluate(() => ck3Open({})); await inFrame(pg, at); await fr.click('#lk'); await pg.waitForTimeout(300); ok(await pg.evaluate(() => !CK3.on && S.tab === 'home'), `${at} a link inside to the app closes it`);

    // the theme, the language, the header's search over it
    await pg.evaluate(() => { ck3Open({ view: 'explore' }); }); await inFrame(pg, at);
    const th = await pg.evaluate(async () => { const was = uiThemeNow(), to = was === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', to); await new Promise((r) => setTimeout(r, 60)); const a = CK3.api.log.filter((x) => x[0] === 'theme').pop()[1]; document.documentElement.setAttribute('data-theme', was); ilSetLang('en'); await new Promise((r) => setTimeout(r, 500)); const l = CK3.api.log.filter((x) => x[0] === 'lang').pop()[1], fr = CK3.fr === window.__fr0 && CK3.on, nav = document.getElementById('g-ck').textContent.trim(); return { to, a, l, fr, nav, W: innerWidth, r: CK3.el.getBoundingClientRect().toJSON(), n: document.getElementById('uiNav').getBoundingClientRect().toJSON() }; });
    ok(th.a === th.to && th.l === 'en' && th.fr && th.nav === 'Cockpit', `${at} theme and language reach the page inside: ${JSON.stringify(th)}`); ok(!(await over(pg)).length, `${at} in English nothing is over it either`);
    if (OUT) await pg.screenshot({ path: `${OUT}/claude-${z}-en.png` }); await pg.evaluate(() => { ilSetLang('ar'); }); await pg.waitForTimeout(400);
    const pk = await pg.evaluate(async () => { uiPeekOn(); const a = CK3.api.log[CK3.api.log.length - 1][0], v = document.getElementById('view').clientWidth; uiPeekOff(); const b = CK3.api.log[CK3.api.log.length - 1][0]; return { a, b, v, on: CK3.on }; }); ok(pk.a === 'hide' && pk.b === 'show' && pk.on, `${at} a part opened from the header's search: the cockpit waits, then goes on: ${JSON.stringify(pk)}`);

    if (z === 'phone') {   // a phone on its side: the cockpit has the whole screen; and back up
      await pg.setViewportSize({ width: 844, height: 390 }); await pg.waitForTimeout(400); const w = await pg.evaluate(() => { const r = CK3.el.getBoundingClientRect(); return { r: [r.left, r.top, r.right, r.bottom].map(Math.round), bars: ['.top', '#tabs', '#uiNav'].map((q) => getComputedStyle(document.querySelector(q)).visibility), same: CK3.fr === window.__fr0 }; });
      ok(JSON.stringify(w.r) === '[0,0,844,390]' && w.bars.every((x) => x === 'hidden') && w.same && !(await over(pg)).length, `${at} on its side the cockpit has the whole screen: ${JSON.stringify(w)}`); if (OUT) await pg.screenshot({ path: `${OUT}/claude-side-cockpit.png` });
      await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(400); ok(await pg.evaluate(() => CK3.el.getBoundingClientRect().top > 60 && getComputedStyle(document.querySelector('#uiNav')).visibility === 'visible'), `${at} upright again the bars are back`);
    }
    ok(asked() === 1, `${at} the page was asked for once in the whole visit (${asked()})`); ok(!pg.errs.length, `${at} console: ${[...new Set(pg.errs)].slice(0, 3).join(' | ')}`); await pg.end();
    console.log(`  ${at} done (${n} checks so far)`);
  }

  // addresses: a fresh visit, a reload, the old page's own addresses, back from a shared link
  for (const [a, r, tab, hash] of [['#c172-cockpit', { view: 'explore' }, 'ckpt'], ['#c172-fly', { view: 'fly' }, 'fly'], ['#c172-fly-final', { view: 'fly', start: 'final' }, 'fly'], ['#c172-mission-m3_takeoff', { view: 'fly', mission: 'm3_takeoff' }, 'fly'], ['#c172-scenarios', { screen: 'scenarios' }, 'ckpt'], ['#c172-logbook', { screen: 'logbook' }, 'ckpt'], ['#c172-cockpit?hl=airspeed_tape&panel=nxi', { view: 'explore', hl: ['airspeed_tape'] }, 'ckpt', '#c172-cockpit']]) {
    const pg = await page(b, 'desk'); await pg.goto(s.url + a); await up(pg); if (await inFrame(pg, `claude address ${a}`)) { const x = await look(pg); ok(same(x.r, r) && x.tab === tab && x.hash === (hash || a), `claude address ${a}: ${JSON.stringify(x)}`); }
    if (a === '#c172-fly-final') { await pg.reload(); await up(pg); await inFrame(pg, 'reload'); ok((await look(pg)).hash === a, 'claude: a reload stays in the cockpit'); await pg.goBack(); await pg.waitForTimeout(600); ok(await pg.evaluate(() => typeof CK3 === 'object' && !CK3.on && S.tab === 'home'), 'claude: back from a shared link stays in the app, on Home'); }
    ok(!pg.errs.length, `claude address ${a} console: ${pg.errs.slice(0, 2).join(' | ')}`); await pg.end(); }
  s.flight = 'real';   // the real page's first lines: alone it goes to the app at the same place, before its big script runs
  for (const [a, r] of [['', '#c172-cockpit'], ['#cockpit', '#c172-cockpit'], ['#fly-final', '#c172-fly-final'], ['#play-m3_takeoff', '#c172-mission-m3_takeoff'], ['#mission-m3_takeoff', '#c172-mission-m3_takeoff'], ['#missions', '#c172-missions'], ['#logbook', '#c172-logbook']]) {
    const pg = await page(b, 'desk'); let ran = false; await pg.exposeFunction('__ran', () => { ran = true; }); await pg.addInitScript(() => { if (/flight/.test(location.pathname)) Object.defineProperty(window, '__flight', { set() { window.__ran(); }, configurable: true }); });
    await pg.route('**/index.html', (q) => q.fulfill({ contentType: 'text/html', body: '<title>app</title>' })); await pg.goto(`${s.url}flight.html${a}`, { waitUntil: 'commit' }); await pg.waitForURL(/index\.html/, { timeout: 15000 }).catch(() => {}); ok(pg.url() === `${s.url}index.html${r}` && !ran, `flight.html${a} goes to index.html${r}: ${pg.url()}, its own script ran: ${ran}`); await pg.end(); }
  { const pg = await page(b, 'desk'); await pg.goto(s.url + 'flight.html?solo=1', { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(500); ok(/flight\.html\?solo=1$/.test(pg.url()) && await pg.evaluate(() => !document.documentElement.classList.contains('emb') && !!document.querySelector('h1').getClientRects().length), 'flight.html?solo=1 stays a page of its own'); await pg.end(); }
  // no page: a plain message and a retry that works. The account's first answer is let through before: it makes the app try again by itself
  { s.flight = 'dead'; const pg = await page(b, 'phone'); await pg.goto(s.url); await up(pg); await pg.waitForTimeout(1500); await pg.click('#g-ck'); await pg.waitForSelector('.ck3Sign [role="alert"]', { timeout: 10000 }).catch(() => {}); const m = await pg.evaluate(() => { const x = document.querySelector('.ck3Sign'); return x && x.innerText; }); ok(/تعذّر فتح القمرة/.test(m || '') && /أعد المحاولة/.test(m || '') && /رجوع/.test(m || ''), `claude: a dead page says so: ${m}`); if (OUT) await pg.screenshot({ path: `${OUT}/claude-phone-fail.png` });
    s.flight = 'stub'; await pg.click('[data-ck3do="again"]'); await inFrame(pg, 'the retry'); ok(await pg.evaluate(() => !document.querySelector('.ck3Sign')), 'claude: the retry opens it'); await pg.end(); }
  await flat(b, s.url, 'claude', '?flat=1'); await flat(b, s.url, 'claude', '', () => { try { localStorage.setItem('birjis-flat', '1'); } catch (e) {} });
  s.close();
}
// the flag brings the old ones back whole, and nothing of the new
async function flat(b, url, name, q, init) {
  const pg = await page(b, 'desk', { init }), at = `${name} flat ${q || '(localStorage)'}`; await pg.goto(url + q); await up(pg); await pg.waitForTimeout(300);
  const x = await pg.evaluate(async () => { const w = (t) => new Promise((r) => setTimeout(r, t)), o = { nav: document.querySelectorAll('#uiNav .tg').length, card: document.querySelectorAll('.ck3Home,#g-ck').length }; setTab('ckpt'); await w(900); o.ck = document.getElementById('tp').children.length; const sh = document.querySelector('#ck7Host'); o.svg = sh && sh.shadowRoot ? sh.shadowRoot.querySelectorAll('svg').length : 0; c7Cockpit('', 'classic'); await w(500); o.tab = S.tab; setTab('fly'); await w(500); o.go = !!document.getElementById('flyGo'); o.scn = FLY.opts && FLY.opts.scn; o.on = CK3.on; o.fr = document.querySelectorAll('#ckLive').length; o.hash = location.hash; flyStart(); await w(2500); const f = document.getElementById('fly'); o.fly = !!(f && !f.hidden && FLY.on); flyStop(); return o; });
  ok(x.nav === 5 && !x.card && x.ck > 0 && x.svg > 0 && x.tab === 'ckpt' && x.go && x.fly && !x.on && !x.fr && !x.hash, `${at}: the old cockpit and the old flight are back: ${JSON.stringify(x)}`); ok(!pg.errs.length, `${at} console: ${pg.errs.slice(0, 2).join(' | ')}`); await pg.end();
}
// ---- where the student is: what the app says of it when the page inside refuses a place, when the account changes, behind the sign-in
// screen, and what back means when a lesson's link brought the student here
const frameOf = (pg) => pg.frames().find((f) => f.parentFrame() === pg.mainFrame());
const spot = (pg) => pg.evaluate(() => ({ on: CK3.on, tab: S.tab, sel: (document.querySelector('.tsub [aria-selected="true"]') || {}).id, hash: location.hash, shows: CK3.api && CK3.api.log ? CK3.api.log.filter((x) => x[0] === 'show').length : -1, last: CK3.api && CK3.api.log ? CK3.api.log.filter((x) => x[0] === 'show' || x[0] === 'hide').pop() : null, on2: !!(CK3.api && CK3.api.state && CK3.api.state().on) }));
const at_ = (x, tab, hash) => x.on && x.tab === tab && x.sel === 't-' + tab && x.hash === hash;
const go = (pg, p) => pg.waitForFunction((q) => location.pathname.endsWith(q[0]) && location.hash === (q[1] || ''), p, { timeout: 15000 }).then(() => true, () => false);
const LOCKED = () => { try { localStorage.setItem('stub-locked', '1'); } catch (e) {} };
async function placesClaude(b) {
  const s = await claudeServer(); let k;
  { // a student without a code: the lock card, closed or left open
    const pg = await page(b, 'desk', { init: LOCKED }); await pg.goto(s.url); await up(pg); await pg.click('#g-ck'); await inFrame(pg, 'locked'); const fr = frameOf(pg);
    for (const [name, q, hash] of [['the tab «طيران»', () => pg.click('#t-fly'), '#c172-fly'], ['the pilot\'s logbook', () => pg.evaluate(() => ck3Open({ screen: 'logbook' })), '#c172-logbook']]) {
      await q(); await pg.waitForTimeout(150); ok((await spot(pg)).hash === hash && await fr.isVisible('[data-l]'), `locked: ${name} puts the lock up at ${hash}`);
      await fr.click('[data-l]'); await pg.waitForTimeout(150); k = await spot(pg); ok(at_(k, 'ckpt', '#c172-cockpit'), `locked: ${name}, the lock closed: the app says where the student really is: ${JSON.stringify(k)}`); }
    await pg.click('#t-fly'); await pg.waitForTimeout(150); await pg.evaluate(() => setTab('gloss')); await pg.waitForTimeout(400); await pg.click('#g-ck'); await inFrame(pg, 'locked, again'); k = await look(pg);
    ok(same(k.r, { view: 'explore' }) && k.tab === 'ckpt' && k.hash === '#c172-cockpit', `locked: left with the lock up, «القمرة» opens the free cockpit, not the lock again: ${JSON.stringify(k)}`); ok(!pg.errs.length, `locked console: ${pg.errs.slice(0, 2).join(' | ')}`); await pg.end(); }
  { // the place stays through a language change and through the last visit's entry still being taken back
    const pg = await page(b, 'desk'); await pg.goto(s.url + '#c172-fly-final'); await up(pg); await inFrame(pg, 'place'); const n0 = (await spot(pg)).shows;
    await pg.evaluate(() => ilSetLang('en')); await pg.waitForTimeout(500); k = await spot(pg); ok(at_(k, 'fly', '#c172-fly-final') && k.shows === n0, `a language change keeps the place and asks nothing of the page inside (${n0} calls before): ${JSON.stringify(k)}`); await pg.evaluate(() => ilSetLang('ar')); await pg.waitForTimeout(300);
    await pg.click('#t-fly'); await pg.waitForTimeout(150); ok((await spot(pg)).shows === n0 + 1, 'the tab pressed again is still a call');
    await pg.evaluate(() => { setTab('gloss'); ck3Open({ view: 'fly', start: 'final' }); }); await pg.waitForTimeout(1000); k = await spot(pg); ok(at_(k, 'fly', '#c172-fly-final'), `left and opened at once: the address of the new place: ${JSON.stringify(k)}`); ok(!pg.errs.length, `place console: ${pg.errs.slice(0, 2).join(' | ')}`); await pg.end(); }
  { // the flat cockpit and the old flight answer the same addresses, at the start and typed
    const flatAt = (pg) => pg.evaluate(() => ({ tab: S.tab, svg: (() => { const h = document.querySelector('#ck7Host'); return h && h.shadowRoot ? h.shadowRoot.querySelectorAll('svg').length : 0; })(), panel: (() => { const h = document.querySelector('#ck7Host'), t = h && h.shadowRoot && h.shadowRoot.querySelector('[data-p][aria-selected="true"]'); return t && t.dataset.p; })(), go: !!document.getElementById('flyGo'), on: CK3.on }));
    for (const [a, tab, panel] of [['#c172-cockpit', 'ckpt', 'nxi'], ['#c172-cockpit?hl=airspeed_tape&panel=classic', 'ckpt', 'classic'], ['#c172-fly', 'fly']]) { const pg = await page(b, 'desk'); await pg.goto(`${s.url}?flat=1${a}`); await up(pg); await pg.waitForTimeout(1500); k = await flatAt(pg); ok(k.tab === tab && !k.on && (tab === 'fly' ? k.go : k.svg > 0 && k.panel === panel), `flat: the address ${a} opens it: ${JSON.stringify(k)}`);
      if (tab === 'fly') { await pg.evaluate(() => { location.hash = '#c172-cockpit'; }); await pg.waitForTimeout(900); k = await flatAt(pg); ok(k.tab === 'ckpt' && k.svg > 0, `flat: an address typed in the open app: ${JSON.stringify(k)}`); } ok(!pg.errs.length, `flat ${a} console: ${pg.errs.slice(0, 2).join(' | ')}`); await pg.end(); } }
  { // from a lesson: back, a reload and back, and «رجوع» go to the lesson; another tab of the app stays in the app
    const pg = await page(b, 'desk'), L = ['/lessons.html', '#E025'], enter = async (w) => { await pg.locator('a[href^="index.html#c172-cockpit?"]:visible').first().click(); await pg.waitForURL(/index\.html/); await up(pg); await inFrame(pg, w); };
    await pg.goto(s.url + 'lessons.html#E025'); await enter('from a lesson'); ok((await spot(pg)).hash === '#c172-cockpit', 'from a lesson: the cockpit is open'); await pg.goBack(); ok(await go(pg, L), `from a lesson: back goes to the lesson: ${pg.url()}`);
    if (!/lessons/.test(pg.url())) await pg.goto(s.url + 'lessons.html#E025'); await enter('from a lesson, reloaded'); await pg.reload(); await up(pg); await inFrame(pg, 'reloaded'); await pg.goBack(); ok(await go(pg, L), `from a lesson: reloaded, then back: ${pg.url()}`);
    if (!/lessons/.test(pg.url())) await pg.goto(s.url + 'lessons.html#E025'); await enter('from a lesson, «رجوع»'); await frameOf(pg).click('[data-x="exit"]'); ok(await go(pg, L), `from a lesson: «رجوع» inside: ${pg.url()}`);
    if (!/lessons/.test(pg.url())) await pg.goto(s.url + 'lessons.html#E025'); await enter('from a lesson, a tab'); await pg.evaluate(() => { location.hash = '#c172-fly-final'; }); await pg.waitForTimeout(300); ok((await spot(pg)).hash === '#c172-fly-final', 'from a lesson: an address typed there');
    await pg.evaluate(() => setTab('gloss')).catch(() => {}); await pg.waitForTimeout(900); k = await pg.evaluate(() => (typeof CK3 === 'object' ? { on: CK3.on, tab: S.tab, hash: location.hash } : null)).catch(() => null); ok(k && !k.on && k.tab === 'gloss' && !k.hash, `from a lesson: another tab stays in the app: ${JSON.stringify(k)} ${pg.url()}`);
    if (k) { await pg.evaluate(() => ck3Open({})); await inFrame(pg, 'opened again there'); await pg.goBack(); await pg.waitForTimeout(500); ok(await pg.evaluate(() => typeof CK3 === 'object' && !CK3.on && S.tab === 'gloss').catch(() => false), `from a lesson: the next visit's back is the app's own again: ${pg.url()}`); await pg.goBack().catch(() => {}); ok(await go(pg, L), `from a lesson: and then the lesson: ${pg.url()}`); }
    ok(!pg.errs.length, `from a lesson console: ${pg.errs.slice(0, 2).join(' | ')}`); await pg.end(); }
  s.close();
}
async function placesSite(b) {
  const { serve } = await import(pathToFileURL(path.join(ROOT, 'scripts/site-server.mjs')).href), s = await serve(path.join(ROOT, 'dist/site')); let stub = true, asked = 0, k;
  s.hook = (q, r, p) => { if (p === '/c172/flight/' && stub) { asked++; r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'x-frame-options': 'SAMEORIGIN' }); r.end(STUB); return true; } return false; };
  const U = (o) => (o === null ? null : { email: 't@example.com', name: '', paidUntil: 0, active: false, admin: false, google: false, password: true, ...o }), CODE = { ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } };
  const open = async (size, p, user = {}) => { const pg = await page(b, size); pg.user = user; await pg.route('**/api/**', (r) => r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"signin"}' })); await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: U(pg.user), config: {} }) })); await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' })); await pg.goto(s.url + p); return pg; };
  const as = async (pg, user) => { pg.user = user; await pg.evaluate(() => acLoad()); await pg.waitForTimeout(400); }, quiet = (pg) => [...new Set(pg.errs)].filter((e) => !/status of 401/.test(e));
  { // a code entered while the cockpit is open: the page inside starts again at the place that was asked for
    const pg = await open('desk', '/#c172-mission-m3_takeoff'); await up(pg); await inFrame(pg, 'account'); asked = 0; await as(pg, CODE); await inFrame(pg, 'account, with the code'); k = await look(pg);
    ok(asked === 1 && same(k.r, { view: 'fly', mission: 'm3_takeoff' }) && k.hash === '#c172-mission-m3_takeoff' && k.tab === 'fly', `a code entered: the page inside again at the same place (${asked}): ${JSON.stringify(k)}`); ok(!quiet(pg).length, `account console: ${quiet(pg).slice(0, 2).join(' | ')}`); await pg.end(); }
  { // signed out over the open cockpit: nothing runs behind the sign-in screen, and it goes on after it
    const pg = await open('desk', '/#c172-cockpit'); await up(pg); await inFrame(pg, 'sign-out'); asked = 0; await as(pg, null); k = await spot(pg); ok(await pg.evaluate(() => !!document.getElementById('acGate')) && k.last && k.last[0] === 'hide' && !k.on2, `signed out: the cockpit stops behind the sign-in screen: ${JSON.stringify(k)}`);
    await as(pg, {}); k = await spot(pg); ok(await pg.evaluate(() => !document.getElementById('acGate')) && k.on2 && at_(k, 'ckpt', '#c172-cockpit') && asked === 0, `signed in again: it goes on, the same page (${asked}): ${JSON.stringify(k)}`); ok(!quiet(pg).length, `sign-out console: ${quiet(pg).slice(0, 2).join(' | ')}`); await pg.end(); }
  { // from the section's page: back goes to it
    const pg = await open('desk', '/c172/'); await pg.locator('a[href="/#c172-cockpit"]:visible').first().click(); await up(pg); await inFrame(pg, 'from the hub'); await pg.goBack(); ok(await go(pg, ['/c172/']), `from the section's page: back goes to it: ${pg.url()}`);
    await pg.goto(s.url + '/c172/'); await pg.evaluate(() => { const a = document.createElement('a'); a.href = '/?ac=c172&tab=ckpt&hl=airspeed_tape'; document.body.appendChild(a); a.click(); }); await up(pg); await inFrame(pg, 'a lesson page\'s link'); k = await look(pg); ok(same(k.r, { view: 'explore', hl: ['airspeed_tape'] }), `a lesson page's link: ${JSON.stringify(k)}`); await pg.goBack(); ok(await go(pg, ['/c172/']), `a lesson page's link: back goes to it: ${pg.url()}`); await pg.end(); }
  stub = false;   // the real page: a student without a code closes the lock card
  { const pg = await open('desk', '/#c172-fly'); await up(pg); const fr = await pg.waitForFunction(() => CK3.api && CK3.api.state && CK3.api.state().ready, null, { timeout: 90000 }).then(() => frameOf(pg), () => null); ok(!!fr, 'the real page is up');
    if (fr) { await fr.waitForSelector('.fl-over[data-name="lock"]:not([hidden])', { timeout: 20000 }).catch(() => {}); k = await spot(pg); ok(at_(k, 'fly', '#c172-fly'), `the lock over the asked place: ${JSON.stringify(k)}`); await fr.click('[data-over-x]'); await pg.waitForTimeout(600); k = await spot(pg); ok(at_(k, 'ckpt', '#c172-cockpit'), `the real page, the lock closed: the app says «استكشاف»: ${JSON.stringify(k)}`); if (OUT) await pg.screenshot({ path: `${OUT}/site-desk-lock-closed.png` }); }
    await pg.end(); }
  s.close();
}
const lessonHl = (id, panel) => { let r = []; const w = (o) => { if (Array.isArray(o)) o.forEach(w); else if (o && typeof o === 'object') { if (!r.length && o.type === 'cockpit' && (o.panel || 'nxi') === panel) r = o.hotspots; Object.values(o).forEach(w); } }; w(JSON.parse(fs.readFileSync(path.join(ROOT, `content/c172/lessons/${id[0] === 'E' ? 'engineer' : 'pilot'}/${id}.json`), 'utf8'))); return r; };

async function site(b) {
  const { serve } = await import(pathToFileURL(path.join(ROOT, 'scripts/site-server.mjs')).href), s = await serve(path.join(ROOT, 'dist/site')); let stub = true, asked = [];
  s.hook = (q, r, p) => { if (p === '/c172/flight/' && stub) { asked.push(q.url); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'x-frame-options': 'SAMEORIGIN' }); r.end(STUB); return true; } return false; };
  const ME = (signed) => JSON.stringify({ user: signed ? { email: 't@example.com', name: '', paidUntil: 0, active: false, admin: false, google: false, password: true } : null, config: {} });
  const open = async (size, p, signed = true) => { const pg = await page(b, size); await pg.route('**/api/**', (r) => r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"signin"}' })); await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: ME(signed) })); await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' })); await pg.goto(s.url + p); return pg; };
  const quiet = (pg) => [...new Set(pg.errs)].filter((e) => !/status of 401/.test(e));   // a locked text answers 401 to a visitor
  for (const z of Object.keys(SIZES)) { asked = []; const pg = await open(z, '/'), at = `site ${z}`; await up(pg); await pg.waitForFunction('typeof ACCT==="object"&&ACCT.loaded', null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(500);
    ok(asked.length === 0 && await pg.evaluate(() => document.querySelectorAll('.ck3Home img').length === 1 && document.querySelector('.ck3Home img').naturalWidth > 0), `${at} Home has the card with its picture, and nothing of the cockpit is asked for`);
    await way(pg, at, 'navigation', () => pg.click('#g-ck'), { view: 'explore' }, '#c172-cockpit', 'ckpt'); ok(JSON.stringify(asked) === '["/c172/flight/?embed=1"]' && await pg.evaluate(() => CK3.fr.contentWindow.__stub.emb), `${at} the frame is the site's own page with ?embed=1: ${asked}`);
    ok(!(await over(pg)).length, `${at} nothing over it`); if (OUT) await pg.screenshot({ path: `${OUT}/site-${z}-cockpit.png` });
    await way(pg, at, 'tab «طيران»', () => pg.click('#t-fly'), { view: 'fly' }, '#c172-fly', 'fly', 'amm'); await pg.goBack(); await pg.waitForTimeout(500); ok(await pg.evaluate(() => !CK3.on && S.tab === 'amm'), `${at} back`);
    if (z === 'desk') { await pg.evaluate(() => ck3Open({})); await inFrame(pg, at); const fr = pg.frames().find((f) => f.parentFrame() === pg.mainFrame()); await fr.evaluate(() => parent.postMessage({ bj: 'ck', ev: 'go', to: '/account/?next=%2Fc172%2Fflight%2F#code' }, '*')); await pg.waitForTimeout(600); ok(await pg.evaluate(() => CK3.on && !!document.querySelector('.bwW,.acW,dialog[open],[role="dialog"]:not([hidden])')), `${at} a lock inside opens the app's own code box, over the cockpit`); if (OUT) await pg.screenshot({ path: `${OUT}/site-desk-code.png` }); }
    ok(!quiet(pg).length, `${at} console: ${quiet(pg).slice(0, 3).join(' | ')}`); await pg.end(); }
  // the links the site has: the lessons' and the hub's, and the two pages' own addresses
  for (const [p, r, tab, hash] of [['/?ac=c172&tab=ckpt&hl=airspeed_tape,attitude_ball&panel=classic', { view: 'explore', hl: ['airspeed_tape', 'attitude_ball'], panel: 'classic' }, 'ckpt', '#c172-cockpit'], ['/?ac=c172&tab=ckpt', { view: 'explore' }, 'ckpt', '#c172-cockpit'], ['/?ac=c172&tab=fly&start=final', { view: 'fly', start: 'final' }, 'fly', '#c172-fly-final'], ['/?ac=c172&tab=fly&mission=m3_takeoff', { view: 'fly', mission: 'm3_takeoff' }, 'fly', '#c172-mission-m3_takeoff'], ['/#c172-cockpit', { view: 'explore' }, 'ckpt', '#c172-cockpit'],
    ['/c172/cockpit/', { view: 'explore' }, 'ckpt', '#c172-cockpit'], ['/c172/cockpit/?hl=airspeed_tape,attitude_ball&panel=classic', { view: 'explore', hl: ['airspeed_tape', 'attitude_ball'], panel: 'classic' }, 'ckpt', '#c172-cockpit']]) {
    const pg = await open('desk', p); await pg.waitForFunction('typeof CK3==="object"', null, { timeout: 30000 }).catch(() => {}); if (await inFrame(pg, `site ${p}`)) { const x = await look(pg); ok(same(x.r, r) && x.tab === tab && x.hash === hash, `site ${p}: ${JSON.stringify(x)}`); await pg.goBack().catch(() => {}); await pg.waitForTimeout(500); ok(await pg.evaluate(() => typeof CK3 === 'object' && !CK3.on && S.tab === 'home').catch(() => false), `site ${p}: back leaves to the app's Home`); } ok(!quiet(pg).length, `site ${p} console: ${quiet(pg).slice(0, 2).join(' | ')}`); await pg.end(); }
  { asked = []; const pg = await open('phone', '/#c172-cockpit', false); await pg.waitForFunction('!!document.querySelector("#acGate")', null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1500); ok(asked.length === 0 && await pg.evaluate(() => !!document.querySelector('#acGate') && document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest('#acGate') !== null), `site: not signed in, the sign-in screen is on top and the cockpit's page waits (${asked})`);
    await pg.unroute('**/api/auth/me'); await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: ME(true) })); await pg.evaluate(() => { acLoad(); }); if (await inFrame(pg, 'site: after signing in')) ok((await look(pg)).hash === '#c172-cockpit' && asked.length === 1, `site: after signing in the cockpit that was asked for opens (${asked})`); await pg.end(); }
  stub = false;   // the real pages
  { const pg = await open('desk', '/c172/flight/#fly-final'); await pg.waitForFunction('location.pathname==="/"&&typeof CK3==="object"&&CK3.on', null, { timeout: 30000 }).catch(() => {}); ok(await pg.evaluate(() => location.hash === '#c172-fly-final' && !!CK3.fr).catch(() => false), `site: /c172/flight/#fly-final opens in the app: ${pg.url()}`); await pg.end(); }
  for (const p of ['/c172/flight/?solo=1', '/c172/cockpit/?flat=1']) { const pg = await open('desk', p); await pg.waitForTimeout(700); ok(pg.url() === s.url + p, `site: ${p} stays: ${pg.url()}`); await pg.end(); }
  for (const f of ['c172/index.html', 'sitemap.xml']) { const t = fs.readFileSync(path.join(ROOT, 'dist/site', f), 'utf8'); ok(!/\/c172\/(cockpit|flight)\//.test(t), `dist/site/${f} still links the two cockpit pages`); } ok(/href="\/#c172-cockpit"/.test(fs.readFileSync(path.join(ROOT, 'dist/site/c172/index.html'), 'utf8')), 'the hub links the cockpit in the app');
  stub = true; await flatSite(open); s.close();
}
async function flatSite(open) { const pg = await open('desk', '/?flat=1&ac=c172&tab=ckpt&hl=airspeed_tape&panel=nxi'); await up(pg); await pg.waitForTimeout(1500); const x = await pg.evaluate(() => ({ tab: S.tab, on: CK3.on, n: (document.querySelector('#ck7Host') || {}).shadowRoot ? 1 : 0, fr: document.querySelectorAll('#ckLive').length })); ok(x.tab === 'ckpt' && !x.on && x.n > 0 && !x.fr, `site ?flat=1: the old cockpit opens from its old link: ${JSON.stringify(x)}`); await pg.end(); }

(async () => {
  for (const f of ['dist/claude/index.html', 'dist/site/index.html']) if (!fs.existsSync(path.join(ROOT, f))) { console.error(`${f} is missing: npm run build, then node tools/pages/review_book.mjs`); process.exit(1); }
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  if (!ONLY || ONLY === 'claude') await claude(b); if (!ONLY || ONLY === 'site') await site(b); if (ONLY !== 'site') await placesClaude(b); if (ONLY !== 'claude') await placesSite(b); await b.close();
  console.log(bad ? `COCKPIT SHELL FAILED: ${bad} of ${n}` : `cockpit shell OK (${n} checks)`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
