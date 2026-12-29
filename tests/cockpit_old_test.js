// what the version before had and the 3D cockpit cannot replace, reached from inside it (the owner's prompt of 2026-12-29, decisions ق269 and ق271):
//   the round dials' drawn panel, the simple flight (more airports, weather), the displays on the model of the aircraft, and the zoom of the held cockpit.
//   node tests/cockpit_old_test.js [phone|desk] [--dir DIR]      after npm run build and node tools/pages/review_book.mjs
// The one frame stays alive under them: the aircraft is as it was left, and «القمرة» and the way back both lead to it.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), at = process.argv.indexOf('--dir'), DIR = path.resolve(at > 0 ? process.argv[at + 1] : path.join(ROOT, 'dist/claude'));
const ONLY = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '';
const SIZES = { phone: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }, desk: { viewport: { width: 1440, height: 900 } } };
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const until = async (fn, ms, what) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) throw new Error('not in time: ' + what); await new Promise((r) => setTimeout(r, 150)); } };

(async () => {
  if (!fs.existsSync(path.join(DIR, 'flight.html'))) { console.error('no ' + DIR + ': run npm run build and node tools/pages/review_book.mjs first'); process.exit(1); }
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(DIR, p === '/' ? 'index.html' : p); if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const URL0 = `http://127.0.0.1:${srv.address().port}/`;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let checks = 0; const bad = [];
  const ok = (v, what) => { checks++; if (!v) { bad.push(what); console.log('  x ' + what); } };
  await Promise.all(Object.keys(SIZES).filter((k) => !ONLY || k === ONLY).map(async (size) => {
    const cx = await br.newContext({ ...SIZES[size], reducedMotion: 'reduce' }), pg = await cx.newPage(); pg.setDefaultTimeout(40000);
    const say = (v, what) => ok(v, `${size}: ${what}`);
    try {
      pg.on('pageerror', (e) => say(false, 'page error: ' + String(e.message).slice(0, 200))); pg.on('console', (m) => { if (m.type() === 'error') say(false, 'console error: ' + m.text().slice(0, 200)); });
      await pg.goto(URL0 + '#c172-cockpit');
      const fr = await until(async () => { for (const f of pg.frames()) if (f !== pg.mainFrame() && await f.evaluate('!!(window.__flight && window.__flight.ready)').catch(() => false)) return f; return null; }, 90000, 'the cockpit');
      const app = () => pg.evaluate(() => ({ tab: S.tab, on: CK3.on, hash: location.hash, frames: document.querySelectorAll('#ckLive iframe').length, bar: !!document.querySelector('#tp .ck3Old button, .ck3Old button'), nav: (document.getElementById('g-ck') || {}).getAttribute ? document.getElementById('g-ck').getAttribute('aria-current') : null }));
      const flap = () => fr.evaluate(() => JSON.stringify(window.__flight.sys.sw)), fov = () => fr.evaluate(() => window.__flight.rig.pose().fov);
      // a press on a button that shows and is in reach (the software-drawn 3D makes a mouse's own press take seconds here)
      const press = (sel) => fr.evaluate((q) => { const b = document.querySelector(q); if (!b) throw new Error('no ' + q); if (b.closest('[inert]') || !b.getClientRects().length || b.disabled) throw new Error('out of reach: ' + q); b.scrollIntoView({ block: 'center' }); b.click(); }, sel);
      // ---- the zoom of the held cockpit
      const wide = await fov(), was = JSON.stringify(await fr.evaluate(() => window.__flight.sys.sw)), box = await (await pg.$('#ckLive iframe')).boundingBox();
      if (size === 'phone') {
        const c = await cx.newCDPSession(pg), X = box.x + box.width * 0.4, Y = box.y + box.height * 0.45, T = (d) => [{ x: X - d, y: Y, id: 0 }, { x: X + d, y: Y, id: 1 }];
        const pinch = async (a, b) => { await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: T(a) }); for (let i = 1; i <= 8; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: T(a + ((b - a) * i) / 8) }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await pg.waitForTimeout(500); };
        await pinch(30, 75); say(await fov() < wide * 0.6, 'two fingers apart enlarge the cockpit');
        say(JSON.stringify(await fr.evaluate(() => window.__flight.sys.sw)) === was, 'and move no control');
        await pinch(110, 20); say(Math.abs(await fov() - wide) < 0.5, 'two fingers together give the whole view back');
      } else {
        await pg.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5); await pg.mouse.wheel(0, -400); await pg.waitForTimeout(400); say(await fov() < wide * 0.8, 'the wheel enlarges the cockpit');
        await pg.mouse.wheel(0, 2000); await pg.waitForTimeout(400); say(Math.abs(await fov() - wide) < 0.5, 'and gives the whole view back');
      }
      await press('[data-panel]'); const near = fr.locator('[data-near="1"]');
      for (let i = 0; i < 12; i++) await press('[data-near="1"]');
      const most = await fov(); say(most > 10 && most < wide / 2, 'the + button enlarges, up to a limit'); const b = await near.boundingBox(); say(b.width >= 44 && b.height >= 44, 'its buttons are 44 px');
      await press('[data-near="-1"]'); say(await fov() > most, 'the − button goes back');
      // ---- the round dials
      await fr.evaluate(() => window.__flight.sys.set('lights.land', 'ON')); const kept = await flap(); say(kept !== was, 'a switch moved before leaving');
      await press('[data-classic]');
      await until(async () => (await app()).bar, 15000, 'the drawn panel'); let a = await app();
      say(a.tab === 'ckpt' && !a.on && a.frames === 1, 'the round dials open in the cockpit\'s place, the 3D one waits'); say(a.nav === 'page', '«القمرة» stays the place in the navigation');
      await pg.locator('.ck-modes [data-m]').first().waitFor({ state: 'attached' });   // the locators see into its shadow root
      const drawn = { classic: await pg.locator('[data-p="classic"]').getAttribute('aria-selected') === 'true', modes: (await pg.locator('.ck-modes [data-m]').allTextContents()).map((x) => x.trim()).join('|') };
      say(drawn.classic, 'on the round dials, not on the displays'); say(drawn.modes.startsWith('استكشاف|أين الجهاز؟|قائمة الفحص|محاكاة|أعطال'), 'with its five modes: ' + drawn.modes);
      await pg.evaluate(() => document.querySelector('.ck3Old button').click()); await until(async () => (await app()).on, 15000, 'the way back');
      a = await app(); say(a.hash === '#c172-cockpit' && a.frames === 1, 'the way back leads to the cockpit'); say(await flap() === kept, 'the aircraft is as it was left');
      // ---- the simple flight
      await fr.evaluate(() => window.__flight.drawer(false)); await press('[data-tab="free"]'); await press('[data-oldfly]');
      await until(async () => (await app()).bar, 15000, 'the simple flight'); a = await app(); say(a.tab === 'fly' && !a.on, 'the simple flight opens');
      say(await pg.evaluate(() => /المطار/.test(document.querySelector('#tp, .panel, main').textContent) && /الطقس|الأجواء/.test(document.body.textContent)), 'with its airports and weather');
      await pg.evaluate(() => document.getElementById('g-ck').click()); await until(async () => (await app()).on, 15000, '«القمرة»'); say((await app()).frames === 1, '«القمرة» leads back to the same frame');
      // ---- leaving them for another section forgets them
      await press('[data-oldfly]'); await until(async () => (await app()).bar, 15000, 'the simple flight again'); await pg.evaluate(() => setTab('parts')); await pg.evaluate(() => setTab('ckpt'));
      await until(async () => (await app()).on, 15000, 'the 3D cockpit after another section'); say(true, 'after another section the cockpit is the 3D one again');
      // ---- the displays on the model
      await press('[data-tab="cockpit"]'); await fr.evaluate(() => window.__flight.drawer(true)); await press('[data-model]');
      await until(() => pg.evaluate(() => S.tab === 'parts' && S.sel === 'c7_g1000_displays_gi275'), 15000, 'the displays on the model'); say(true, 'the displays are chosen on the model');
    } catch (e) { say(false, 'stopped: ' + String(e.message).split('\n')[0]); }
    await cx.close();
  }));
  await br.close(); srv.close();
  console.log(bad.length ? `cockpit_old_test: ${bad.length} FAILED of ${checks}` : `cockpit_old_test OK (${checks} checks)`); process.exit(bad.length ? 1 : 0);
})();
