// RETIRED (A8, 2026-12) with the dialog it tests (legacy/src/js/191-x_c172_dialog.js): not in check.sh, and it fails on today's build,
// which has no #c7Btn. The in-app Cessna 172 is tested by tests/c172_test.js (plain Claude copy) and tests/c172_app_test.js.
// The Cessna 172 3D-only viewer (x_c172.js) of the plain Claude copy (dist/aircraft-atlas.html, no /c172/ pages there; on the website
// the same button goes to the v2 section /c172/, tested in tests/regression.js): opens from its button, draws a model, turns with a drag,
// zooms, spins the propeller, closes with Escape (focus back on the button) and frees its WebGL context, leaves the selected airliner alone,
// fits 360 px, speaks English, and says why when there is no 3D. Screenshots go to tests/c172_out/ for a human look.
// The copy loads three.js r128 from cdnjs and the fonts from Google: both are answered here from node_modules (no network).
// usage: node legacy/tests/c172_dialog_test.js        (after restoring the dialog, see legacy/README.md, and ./build.sh)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), APP = ROOT + '/dist/aircraft-atlas.html', OUT = __dirname + '/c172_out', THREE = fs.readFileSync(ROOT + '/node_modules/three/build/three.min.js');
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.js': 'application/javascript', '.woff2': 'font/woff2' };
const fails = []; let n = 0; const ok = (c, what) => { n++; if (!c) { fails.push(what); console.log('FAIL', what); } };
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]);
    if (p !== '/' && p !== '/index.html') { r.writeHead(404); return r.end('not found'); }
    r.writeHead(200, { 'Content-Type': TYPES['.html'] }); fs.createReadStream(APP).pipe(r); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const URL = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  async function open(w, o = {}) {
    const ctx = await b.newContext({ viewport: { width: w, height: o.h || 820 } }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push('page error: ' + String(e).slice(0, 200)));
    pg.on('console', m => { if (m.type() === 'error' && !(o.allowNet && /Failed to load resource/.test(m.text()))) errs.push('console: ' + m.text().slice(0, 200)); });
    await pg.addInitScript(() => { try { localStorage.setItem('birjis-preview-user', JSON.stringify({ email: 't@example.com', name: '', paidUntil: 0, active: false, admin: false, google: false, password: false, preview: true })); } catch (e) {} });   // the Claude copy's preview sign-in, already done on this device (186c acPvUser)
    await pg.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: THREE }));
    await pg.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await pg.route('**/api/auth/me', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"user":{"email":"t@example.com","name":"","paidUntil":0,"active":false,"admin":false,"google":false,"password":true},"config":{}}' }));
    if (o.setup) await o.setup(pg);
    await pg.goto(URL, { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof c7Open==="function"', null, { timeout: 30000 }); await pg.waitForTimeout(900);
    if (await pg.evaluate('!!document.querySelector(\'meta[name="birjis-acct"]\')||typeof c7Where!=="function"||!!c7Where()')) errs.push('this is not the plain Claude copy (c7Where must be null)');
    if (o.en) { await pg.evaluate('ilSetLang("en")'); await pg.waitForTimeout(500); }
    return { ctx, pg, errs };
  }
  /* share of canvas pixels that differ from the background colour (the model is drawn) */
  const drawn = pg => pg.evaluate(() => { const c = document.querySelector('#c7View canvas'); if (!c) return 0; C7.r.r.render(C7.r.sc, C7.r.cam); /* same task: the drawing buffer is not kept */ const t = document.createElement('canvas'); t.width = 120; t.height = 90; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 120, 90);
    const d = g.getImageData(0, 0, 120, 90).data, r0 = d[0], g0 = d[1], b0 = d[2]; let k = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - r0) + Math.abs(d[i + 1] - g0) + Math.abs(d[i + 2] - b0) > 40) k++; return k / (d.length / 4); });
  const done = async (S, tag) => { S.errs.forEach(e => ok(false, `${tag}: ${e}`)); await S.ctx.close(); };

  for (const [w, tag] of [[1280, 'desktop'], [360, 'phone']]) {
    const S = await open(w), pg = S.pg;
    const before = await pg.evaluate('S.ac');
    ok(await pg.evaluate('!!document.querySelector(".top .seg #c7Btn")'), tag + ': the Cessna 172 button sits with the aircraft');
    ok(await pg.evaluate('document.getElementById("c7Btn").getAttribute("aria-haspopup")') === 'dialog', tag + ': in the Claude copy the button opens a dialog');
    ok(!(await pg.evaluate('document.documentElement.scrollWidth>innerWidth+1')), tag + ': header still fits without sideways scroll');
    await pg.click('#c7Btn'); await pg.waitForSelector('.c7 canvas'); await pg.waitForTimeout(1500);
    const share = await drawn(pg); ok(share > 0.04, `${tag}: the model is drawn (${(share * 100).toFixed(1)}% of the view)`);
    ok(await pg.evaluate('S.ac') === before && await pg.evaluate('document.querySelector(".top .seg [aria-pressed=true]").dataset.ac') === before, tag + ': the selected airliner is unchanged');
    const box = await pg.evaluate('(r=>[r.left,r.right,r.top,r.bottom])(document.querySelector(".c7Box").getBoundingClientRect())'); ok(box[0] >= 0 && box[1] <= w && box[2] >= 0, `${tag}: the viewer fits the screen ${box}`);
    await pg.screenshot({ path: `${OUT}/c172-${tag}.png` });
    // drag turns it, the wheel zooms, the propeller spins
    const v = await pg.evaluate('(r=>[r.left+r.width/2,r.top+r.height/2])(document.querySelector("#c7View canvas").getBoundingClientRect())');
    const th0 = await pg.evaluate('C7.r.cam.position.x'); await pg.mouse.move(v[0], v[1]); await pg.mouse.down(); await pg.mouse.move(v[0] + 140, v[1] - 30, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(200);
    ok(Math.abs(await pg.evaluate('C7.r.cam.position.x') - th0) > 0.5, tag + ': a drag turns the view');
    const r0 = await pg.evaluate('C7.r.cam.position.length()'); await pg.mouse.wheel(0, -400); await pg.waitForTimeout(250); ok(await pg.evaluate('C7.r.cam.position.length()') < r0, tag + ': the wheel zooms in');
    await pg.click('#c7Prop'); const a0 = await pg.evaluate('C7.prop.rotation.x'); await pg.waitForTimeout(500); ok(await pg.evaluate('C7.prop.rotation.x') !== a0 && await pg.evaluate('document.getElementById("c7Prop").getAttribute("aria-pressed")') === 'true', tag + ': the propeller turns');
    await pg.screenshot({ path: `${OUT}/c172-${tag}-turned.png` });
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
    ok(await pg.evaluate('!document.querySelector(".c7")&&C7.r===null&&C7.raf===0'), tag + ': Escape closes and frees the renderer');
    ok(await pg.evaluate('document.activeElement&&document.activeElement.id') === 'c7Btn', tag + ': focus goes back to the button');
    await pg.click('#c7Btn'); await pg.waitForSelector('.c7 canvas'); await pg.click('#c7X'); ok(await pg.evaluate('!document.querySelector(".c7")'), tag + ': the × button closes too');
    await done(S, tag);
  }
  // English
  let S = await open(1280, { en: true }); await S.pg.click('#c7Btn'); await S.pg.waitForSelector('.c7 canvas');
  const t = await S.pg.evaluate('document.querySelector(".c7Box").innerText'); ok(/Cessna 172/.test(t) && /3D view only/.test(t) && !/[ء-ي]/.test(t), 'English viewer: ' + t.slice(0, 90).replace(/\s+/g, ' ')); await done(S, 'en');
  // no 3D: a plain sentence instead of a blank box
  S = await open(400, { allowNet: true, setup: pg => pg.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', r => r.abort('failed')) }); await S.pg.click('#c7Btn'); await S.pg.waitForTimeout(300);
  ok(/three\.js/.test(await S.pg.evaluate('(document.querySelector(".c7Fail")||{}).textContent||""')), 'no three.js: the viewer says why'); await done(S, 'no3d');
  await b.close(); srv.close();
  console.log(fails.length ? `C172 FAILED: ${fails.length} of ${n}` : `C172 OK: ${n} checks`); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
