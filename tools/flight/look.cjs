// A quick look at the live cockpit (no judging, no app round it): builds the v2 pages only (a few seconds) and takes pictures of
// /c172/flight/?solo=1 with the camera, the start and the switches asked for. dist/site must exist (one full `npm run build` first,
// or a copy of another worktree's dist).
//
//   node tools/flight/look.cjs --out <dir> [--no-build] [--size desk,ipad,phone] [--shots runway,explore,…] [--dpr 1] [--stats]
//
//   shots: runway (lined up, from the seat) · hold · level (cruise) · final · cold (explore, cold and dark) · explore (engine running) ·
//          left, right, up, down (head turned from the seat) · chase (outside) · night (lined up at night) · dusk ·
//          shadow (from the seat, over the right sill: the aircraft's own shadow on the runway) ·
//          any camera preset of the cockpit (yoke, pedestal, … : __flight.views()) · clean-<shot> hides the page's own buttons ·
//          <shot>@dusk, <shot>@night: the same at that time of day
//   --eval "<js>"   run in the page before the pictures (window.__flight, window.__sim)
//   --stats         prints draw calls, triangles and the seat frame's cost (software drawing: only for comparing)
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const { SOLO, PAID_ME, go } = require('../../tests/lib/ck_page.cjs');
const ROOT = path.resolve(__dirname, '../..'), DIST = path.join(ROOT, 'dist/site');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }, has = (n) => process.argv.includes('--' + n);
const SIZES = { desk: [1440, 900, false], ipad: [1180, 820, true], phone: [390, 844, true], land: [844, 390, true] };
const STARTS = { runway: 'lineup', hold: 'hold', level: 'cruise', final: 'final', chase: 'cruise', night: 'lineup', dusk: 'lineup', left: 'lineup', right: 'lineup', up: 'lineup', down: 'lineup', shadow: 'lineup' };
const TURN = { left: [-70, 0], right: [70, 0], up: [0, 35], down: [0, -40], shadow: [72, -26] };   // degrees
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
(async () => {
  const out = path.resolve(arg('out', '/tmp/look')); fs.mkdirSync(out, { recursive: true });
  if (!has('no-build')) execFileSync('node', [path.join(ROOT, 'tools/pages/build.mjs')], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
  const srv = http.createServer((q, r) => { let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(DIST)) { r.writeHead(403); return r.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let bad = 0;
  for (const size of arg('size', 'desk').split(',')) {
    const [width, height, touch] = SIZES[size], ctx = await b.newContext({ viewport: { width, height }, isMobile: touch, hasTouch: touch, deviceScaleFactor: +arg('dpr', 1), reducedMotion: 'reduce', serviceWorkers: 'block' }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => { bad++; console.log('ERROR', String(e.stack || e).slice(0, 600)); }); pg.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('console', m.text().slice(0, 300)); } });
    await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /auth\/me/.test(r.request().url()) ? JSON.stringify(PAID_ME) : /progress/.test(r.request().url()) ? '{"lessons":{},"parts":[],"badges":[],"days":[]}' : '{"modes":null,"facts":{}}' }));
    await pg.goto(U + SOLO); await pg.waitForFunction('!!window.__ck&&!!window.__flight', null, { timeout: 60000 });
    for (const full of arg('shots', 'runway,explore').split(',')) {
      const [shot, at] = full.split('@'), clean = shot.startsWith('clean-'), n = clean ? shot.slice(6) : shot;
      await go(pg, n in STARTS ? { view: 'fly', start: STARTS[n] } : { view: 'explore', start: n === 'cold' ? 'ramp_cold' : 'lineup' });
      const js = arg('eval', ''); if (js) await pg.evaluate(js);
      await pg.evaluate(({ n, turn, clean, at }) => {
        const F = window.__flight;
        F.flight.setTime(at || (n === 'night' || n === 'dusk' ? n : 'day'));
        const vs = F.views().find((v) => v.name === n); if (vs) F.rig.setPreset(n, { instant: true });
        if (turn) { F.rig.resetLook({ instant: true }); F.rig.look(turn[0] * innerHeight / 55, turn[1] * innerHeight / 55); };
        document.documentElement.classList.toggle('look-clean', clean);
        if (!document.getElementById('lookcss')) document.head.insertAdjacentHTML('beforeend', '<style id="lookcss">.look-clean .fl-app>:not(.fl-stage),.look-clean .fl-stage>:not(canvas){visibility:hidden!important}</style>');
      }, { n, turn: TURN[n] || null, clean, at });
      if (n === 'chase') await pg.evaluate(() => window.__flight.flight.cycleCamera()); else await pg.evaluate(() => { const f = window.__flight.flight; for (let i = 0; i < 4 && f.extcam.mode !== 'cockpit'; i++) f.cycleCamera(); });
      await pg.waitForTimeout(700); await pg.waitForFunction(() => !window.__flight.rig.moving, null, { timeout: 20000 }).catch(() => {});
      await pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const f = path.join(out, `${size}-${full}.jpg`); await pg.screenshot({ path: f, type: 'jpeg', quality: 88, timeout: 120000 }); console.log(f);
      if (has('stats')) console.log(JSON.stringify(await pg.evaluate(() => { const F = window.__flight, p = F.perf && F.perf(); return { draw: p && p.draw, cockpit: F.cockpit.stats && F.cockpit.stats(), dpr: F.renderer.getPixelRatio() }; })));
    }
    await ctx.close();
  }
  await b.close(); srv.close(); if (bad) { console.log(bad + ' page errors'); process.exitCode = 1; }
})().catch((e) => { console.log(String(e.stack || e)); process.exit(1); });
