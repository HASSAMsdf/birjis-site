// The first screen of the full Claude copy (dist/claude) on a device with a real graphics card. The browser of every other test draws in software
// and says that it is a robot, and there the app leaves its opening scene (src/js/154) out: that is how two cards read on top of the opening
// scene's title reached the owner's phone unseen (2026-12-22). Here the page is told of a phone's graphics chip and of a person.
// usage: node tests/first_open_test.js [--dir DIR] [--shots DIR]
const http = require('http'), fs = require('fs'), path = require('path'); let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : d; }, DIR = arg('--dir', path.join(path.dirname(__dirname), 'dist/claude')), SHOTS = arg('--shots', ''); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let root = DIR;
// every frame from the first one: before 2026-12-23 the aircraft tab's empty frame stood there until the script had run, then Home without
// its cards, then Home with them (measured on 390x844: layout shift 1.38). Now a waiting sign, then the whole Home
const FILM = () => { const F = window.__film = { wait: 0, bare: 0, card: 0, cls: 0 }, vis = (q) => { const e = document.querySelector(q); return !!e && getComputedStyle(e).visibility === 'visible' && e.getClientRects().length > 0; };
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput && !F.done) F.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
  const step = () => { if (F.done) return; if (document.body) { const home = document.querySelector('.uiHome'), up = document.documentElement.classList.contains('boot');
    if (vis('.bootW')) F.wait++; if (!home && (vis('#tabs') || vis('footer') || vis('#view'))) F.bare++; if (home && !up && window.BIRJIS_C172 && window.BIRJIS_C172.hold && !document.querySelector('.ck3Home')) F.card++;
    if (home && !up && !F.t) F.t = performance.now(); if (F.t && performance.now() - F.t > 600) F.done = 1; } requestAnimationFrame(step); }; requestAnimationFrame(step); };
const film = async (pg, at) => { const f = await pg.evaluate('window.__film'); ok(f.wait > 0 && !f.bare && !f.card && f.t && f.cls < 0.1, `${at}: a waiting sign, then the whole first screen, and nothing jumps ${JSON.stringify(f)}`); };
const fails = []; let n = 0; const ok = (c, m) => { n++; if (!c) fails.push(m); console.log((c ? 'ok   ' : 'FAIL ') + m); };
// texts that a person can see now and that lie on each other: [text, text]
const OVER = `(() => { const T = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
  while ((t = w.nextNode())) { const s = t.data.trim(), e = t.parentElement; if (!s || !e || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|OPTION)$/.test(e.tagName) || e.closest('canvas') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;   // a canvas shows its own text to screen readers only
    let sr = false; for (let x = e; x && !sr; x = x.parentElement) { const q = x.getBoundingClientRect(); sr = q.width <= 2 && q.height <= 2 && getComputedStyle(x).overflow !== 'visible'; } if (sr) continue;
    let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; if (o < 0.05) continue; const g = document.createRange(); g.selectNodeContents(t);
    for (const r of g.getClientRects()) if (r.width > 3 && r.height > 3 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) T.push([s.slice(0, 30), e, r]); }
  const bar = (e) => !!e.closest('#uiNav,.top'), out = [];
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const [a, ea, p] = T[i], [b, eb, q] = T[j]; if (ea === eb || ea.contains(eb) || eb.contains(ea) || bar(ea) !== bar(eb)) continue;
    const x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 3 && y > 0.3 * Math.min(p.height, q.height)) out.push([a, b]); }
  return { texts: T.length, over: out }; })()`;
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, path.basename(q.url.split(/[?#]/)[0]) || 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': /\.js$/.test(f) ? 'text/javascript' : 'text/html; charset=utf-8' }); r.end(fs.readFileSync(f)); });
  await new Promise((d) => srv.listen(0, '127.0.0.1', d)); const URL0 = `http://127.0.0.1:${srv.address().port}/`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [w, h, touch] of [[390, 844, true], [1280, 800, false]]) {
    const at = `${w}x${h}`, ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
    await pg.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
      for (const K of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (K) { const o = K.prototype.getParameter; K.prototype.getParameter = function (x) { return x === 37446 ? 'Adreno (TM) 740' : o.call(this, x); }; } });
    await pg.addInitScript(FILM);
    const shot = async (k) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${w}-${k}.png`) }); }, until = async (f, ms = 12000) => { for (const t0 = Date.now(); Date.now() - t0 < ms; await pg.waitForTimeout(150)) { const v = await pg.evaluate(f).catch(() => null); if (v) return v; } return null; };
    const over = async (k) => { const r = await pg.evaluate(OVER); ok(r.texts > 3 && !r.over.length, `${at} ${k}: no text lies on another (${r.texts} texts) ${JSON.stringify(r.over.slice(0, 3))}`); await shot(k); };
    await pg.goto(URL0); ok(await until(`typeof UIS==='object'&&UIS.on&&document.documentElement.classList.contains('uiIntro')`), `${at} opens on the opening scene, as on a real phone`); await pg.waitForTimeout(1500); await over('1-open');
    // the aircraft is seen, and it is not behind the title: white wings under white letters
    const bright = async (box) => { const png = (await pg.screenshot({ clip: box })).toString('base64'); return pg.evaluate(async (s) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, i.width, i.height).data; let k = 0; for (let j = 0; j < d.length; j += 4) if (d[j] > 130 && d[j + 1] > 130 && d[j + 2] > 130) k++; return k / (d.length / 4); }, png); };
    const box = (q) => pg.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: Math.max(0, r.x), y: r.y, width: Math.min(r.width, innerWidth), height: r.height }; }, q), tb = await box('.idIT'), fb = await box('#idIFrame');
    await pg.addStyleTag({ content: '.idIT.probe{visibility:hidden}' }); await pg.evaluate(`document.querySelector('.idIT').classList.add('probe')`); const inT = await bright(tb), inF = await bright(fb); await pg.evaluate(`document.querySelector('.idIT').classList.remove('probe')`);
    ok(inF > 0.01, `${at} the aircraft is in the window (${(inF * 100).toFixed(1)}% of it is bright)`); ok(inT < 0.01, `${at} the title is not over the aircraft (${(inT * 100).toFixed(1)}% bright behind it)`);
    for (const p of [0.3, 0.6, 0.9]) { await pg.evaluate(`uiIntroSetP(${p})`); await pg.waitForTimeout(150); await over(`2-window-${p}`); } await pg.evaluate('uiIntroSetP(0)');
    // out by the button, by a real tap: the cards come, and the first of them can be pressed
    const sk = await box('#idSkip'); await (touch ? pg.touchscreen.tap(sk.x + sk.width / 2, sk.y + sk.height / 2) : pg.mouse.click(sk.x + sk.width / 2, sk.y + sk.height / 2));
    ok(await until(`!document.documentElement.classList.contains('uiIntro')&&document.querySelector('.ck3Home').checkVisibility({opacityProperty:true,visibilityProperty:true})`), `${at} «تخطّي المقدمة» opens the page`); await pg.waitForTimeout(700); await over('3-page');
    const free = (card, k) => pg.evaluate(([q, k]) => { const a = document.querySelector(q), x = a.querySelector(k); if (q === '.ck3Home') a.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = x.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e && x.contains(e); }, [card, k]);
    ok(await free('.secv2', 'a,button'), `${at} the first card's button is free to press`); ok(await free('.ck3Home', '[data-ck3="explore"]') && await free('.ck3Home', '[data-ck3="free"]'), `${at} so are the two buttons of the cockpit's card`);
    // back at the top the scene closes in again, and a swipe or the wheel opens it
    const move = async (dir) => { if (!touch) { await pg.mouse.move(w / 2, h / 2); for (let i = 0; i < 6; i++) { await pg.mouse.wheel(0, dir * 200); await pg.waitForTimeout(60); } return; }
      const c = await ctx.newCDPSession(pg), y0 = h / 2 - dir * -130; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: y0 }] }); for (let i = 1; i <= 13; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: y0 - dir * i * 20 }] }); await pg.waitForTimeout(20); } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    await pg.evaluate('scrollTo(0,0)'); await move(-1); ok(await until(`document.documentElement.classList.contains('uiIntro')`, 3000), `${at} pulling down at the top brings the scene back`); await pg.waitForTimeout(400); await over('4-again');
    for (let i = 0; i < 3 && await pg.evaluate(`document.documentElement.classList.contains('uiIntro')`); i++) await move(1); ok(await until(`!document.documentElement.classList.contains('uiIntro')`, 3000), `${at} a ${touch ? 'swipe' : 'wheel turn'} opens it`);
    // away and back
    await pg.evaluate(`setTab('parts')`); await pg.waitForTimeout(700); await over('5-aircraft'); await pg.evaluate(`setTab('home');scrollTo(0,0)`); await pg.waitForTimeout(900); await over('6-home-again');
    // the scene's own buttons to the cockpit: the words and the places of its card
    const ck = await pg.evaluate(() => [...document.querySelectorAll('.idBtn[data-uih]')].map((b) => b.textContent.trim() + '|' + b.dataset.uih).filter((x) => /قمرة|طيران|حلّق|fly|ck/.test(x))); ok(ck.join() === 'ادخل القمرة|go:ckpt,ادخل القمرة|go:ckpt,طيران حر|ck:free', `${at} the scene leads to the one cockpit: ${ck}`);
    await pg.evaluate(`document.querySelector('.idBtn[data-uih="ck:free"]').click()`); ok(await until(`CK3.on&&location.hash==='#c172-free'`, 4000), `${at} «طيران حر» there opens the cockpit at its free flight`); await pg.evaluate(`setTab('home')`); await pg.waitForTimeout(300);
    await film(pg, at); ok(!errs.length, `${at} no console error ${[...new Set(errs)].slice(0, 3).join(' | ')}`); await ctx.close();
  }
  // a device without the opening scene (Home at once), and the website's page: the same rule
  for (const [name, dir, w, h] of [['copy, no scene', DIR, 390, 844], ['copy, no scene', DIR, 1280, 800], ['website', path.join(path.dirname(__dirname), 'dist/site'), 390, 844]]) {
    if (!fs.existsSync(path.join(dir, 'index.html'))) continue; root = dir;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500, isMobile: w < 500 }), pg = await ctx.newPage(); await pg.addInitScript(FILM); await pg.goto(URL0); await pg.waitForFunction(`document.querySelector('.uiHome')&&!document.documentElement.classList.contains('boot')`, null, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(800); await film(pg, `${w}x${h} ${name}`); await ctx.close();
  }
  await b.close(); srv.close(); console.log(fails.length ? `FIRST OPEN: ${fails.length} of ${n} checks failed` : `FIRST OPEN OK: ${n} checks`); process.exit(fails.length ? 1 : 0);
})();
