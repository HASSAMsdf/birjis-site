// A look at the play screen's overlay and the game's map (site/v2/flight/playhud.js, map_view.js, play.css) without the cockpit: the two
// modules over a picture of the seat or the outside view, in the states asked for. No judging but this: the buttons that show are whole,
// ≥ 44 px, clear of each other, and no error is logged. A few seconds; it needs neither dist nor the network.
//
//   node tools/flight/look_play.cjs --out <dir> [--seat <png>] [--out-view <png>] [--size 844x390,667x375,…] [--state seat,chase,…] [--dpr 1] [--lang en] [--hand right] [--motion]
//
//   states: seat (a stage with the student's button) · free (no line) · chase (the read-outs) · hidden · pause · keys (desktop) · map · mapout
//           (four steps out) · turn (at 390x844 unless --size) · fresh (a new line, whole)
//   --acts   the taps, the keys and the focus as well: what each button reports, the scene under it left alone, the pause card and the turn
//            screen keeping the focus, Escape, and the map drawing no more than about five times a second
//   --seat, --out-view   pictures to put behind (a stage's own pixels; stretched over the window); without them a plain sky and grass
//   The dashed boxes are the flight controls and the displays as flyframe.js places them today (no bar): only to see what meets what.
const fs = require('fs'), path = require('path'), http = require('http');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const ROOT = path.resolve(__dirname, '../..'), esbuild = require('esbuild');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }, has = (n) => process.argv.includes('--' + n);
const J = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8')), uri = (f) => (f ? `data:image/png;base64,${fs.readFileSync(f).toString('base64')}` : '');
const STATES = arg('state', 'seat,free,chase,hidden,pause,keys,map,mapout,turn').split(','), SIZES = arg('size', '844x390,667x375,1180x820,1440x900').split(',').map((s) => s.split('x').map(Number));
const face = (fam, dir, w, sub) => `@font-face{font-family:'${fam}';font-weight:${w};src:url(/node_modules/@fontsource/${dir}/files/${dir}-${sub}-${w}-normal.woff2) format('woff2');unicode-range:${sub === 'arabic' ? 'U+0600-06FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFF' : 'U+0000-00FF,U+2013-2022,U+2190-2193'}}`;
(async () => {
  const out = path.resolve(arg('out', '/tmp/look-play')); fs.mkdirSync(out, { recursive: true });
  const js = (await esbuild.build({ stdin: { contents: `export { createPlayHud, aimX } from './site/v2/flight/playhud.js'; export { createMapView } from './site/v2/flight/map_view.js';
    export { createLayout } from './site/v2/flight/layout.js'; export { flyFrame, flyGeom } from './site/v2/flight/flyframe.js'; export { makeParams } from './sim/params.js'; export { standOf } from './site/v2/flight/place.js'; export { createI18n } from './site/v2/flight/i18n.js';
    export { WORDS } from './site/v2/flight/i18n_words.js'; export { WORDS as C2 } from './site/v2/flight/i18n_c2.js';`, resolveDir: ROOT, loader: 'js' }, bundle: true, write: false, format: 'iife', globalName: 'M', logLevel: 'error' })).outputFiles[0].text;
  const css = ['base.css', 'flight/flight.css', 'flight/play.css'].map((f) => fs.readFileSync(path.join(ROOT, 'site/v2', f), 'utf8')).join('\n');
  const fonts = [[400, 'arabic'], [600, 'arabic'], [400, 'latin'], [600, 'latin']].map(([w, s]) => face('IBM Plex Sans Arabic', 'ibm-plex-sans-arabic', w, s)).join('') + [400, 600].map((w) => face('IBM Plex Mono', 'ibm-plex-mono', w, 'latin')).join('');
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${fonts}${css}
    .bg{position:absolute;inset:0;background:linear-gradient(#9cc3e6 0 24%,#5f7f3a 24% 40%,#26262a 40%) 0 0/100% 100%}.z{position:absolute;border:1px dashed #fff8;border-radius:12px;background:#1118}.z.d{border-color:#5fa4ea;background:none}</style></head>
    <body><div class="fl-app" dir="rtl" lang="ar" data-view="fly" style="display:block"><div class="fl-stage" dir="ltr" style="position:absolute;inset:0"><div class="bg"></div></div></div><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
  const srv = http.createServer((q, r) => { if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(html); }
    const f = path.join(ROOT, decodeURIComponent(q.url)); if (!/^\/node_modules\/@fontsource\/[\w./-]+\.woff2$/.test(q.url) || !fs.existsSync(f)) { r.writeHead(q.url === '/favicon.ico' ? 204 : 404); return r.end(); } r.writeHead(200, { 'content-type': 'font/woff2' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}/`;
  const data = { WORLD: J('data/world.json'), VALUES: J('data/c172s-training-values.json'), CONTROLS: J('data/cockpit-controls.json'), CK: J('content/c172/cockpit.json'), MISSIONS: J('data/missions.json') }, seat = uri(arg('seat', '')), outside = uri(arg('out-view', ''));
  const eq = (n, a, e) => { if (JSON.stringify(a) !== JSON.stringify(e)) fail(`${n}: ${JSON.stringify(a)}, not ${JSON.stringify(e)}`); };
  async function acts() {
    const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce' }), pg = await ctx.newPage(); pg.on('pageerror', (e) => fail(`acts: ${e}`)); await pg.goto(U);
    await pg.evaluate((data) => {
      const stage = document.querySelector('.fl-stage'), P = M.makeParams(data.VALUES); window.got = []; window.scene = 0;
      stage.addEventListener('pointerdown', () => window.scene++); window.keysOut = 0; window.addEventListener('keydown', () => window.keysOut++);
      window.shut = 0; window.map = M.createMapView({ root: stage, world: data.WORLD, P, onClose: () => window.shut++ });
      window.hud = M.createPlayHud({ root: stage, desktop: true, hasFull: true, onAct: (a) => { got.push(a); if (a === 'pause') hud.set({ paused: true }); if (a === 'resume') hud.set({ paused: false }); if (a === 'hide') hud.set({ hidden: !document.querySelector('.fl-ph').hasAttribute('data-hidden') }); } });
      hud.set({ canWalk: true, hasList: true, tick: 'أكّد', take: true, objective: 'سطر' });
    }, data);
    const got = () => pg.evaluate(() => got.splice(0)), focus = () => pg.evaluate(() => { const a = document.activeElement; return a.dataset.act || (a.hasAttribute('data-page-back') ? 'back' : a.tagName); }), corner = (a) => pg.click(`.fl-ph-bar [data-act="${a}"]`);
    for (const a of ['cam', 'radio', 'map', 'full', 'exit']) await corner(a);
    await pg.click('.fl-ph-tick'); await pg.click('.fl-ph-take'); eq('the corners and the buttons of the line', await got(), ['cam', 'radio', 'map', 'full', 'exit', 'tick', 'take']);
    eq('taps on the overlay that reached the scene', await pg.evaluate(() => scene), 0);
    for (const [x, y] of [[590, 400], [590, 20], [250, 300]]) await pg.mouse.click(x, y); eq('taps beside the buttons (and on the line) that reached the scene', await pg.evaluate(() => scene), 3);
    await corner('hide'); eq('hidden: what still takes a tap', await pg.evaluate(() => Object.keys(hud.boxes())), ['hide', 'pause']); await corner('hide'); await got();
    await corner('pause'); eq('paused', [await got(), await focus()], [['pause'], 'resume']);
    const ring = []; for (let i = 0; i < 9; i++) { await pg.keyboard.press('Tab'); ring.push(await focus()); } eq('Tab goes round the card', ring, ['list', 'walk', 'mute', 'settings', 'keys', 'full', 'restart', 'exit', 'resume']);
    await pg.keyboard.press('Shift+Tab'); eq('and back', await focus(), 'exit');
    for (const a of ['list', 'walk', 'mute', 'settings', 'full', 'restart', 'exit']) await pg.click(`.fl-ph-card [data-act="${a}"]`); eq('the card', await got(), ['list', 'walk', 'mute', 'settings', 'full', 'restart', 'exit']);
    await pg.click('.fl-ph-card [data-act="keys"]'); eq('the keys', [await got(), await focus()], [['keys'], 'back']); await pg.keyboard.press('Escape'); eq('Escape from the keys: the card again', [await got(), await focus()], [[], 'keys']);
    const n = await pg.evaluate(() => keysOut); await pg.keyboard.press('Escape'); eq('Escape resumes, once, and the focus is back', [await got(), await focus(), await pg.evaluate(() => keysOut) - n], [['resume'], 'pause', 0]);
    eq('the card is gone', await pg.evaluate(() => !!hud.boxes().card), false);
    await pg.evaluate(() => hud.set({ paused: true, card: false })); eq('paused without the card', await pg.evaluate(() => !!hud.boxes().card), false); await corner('pause'); eq('the pause button resumes then', await got(), ['resume']);
    await pg.evaluate(() => hud.set({ turn: true, card: null })); eq('the turn screen', [await focus(), await pg.evaluate(() => !!hud.boxes().turn)], ['exit', true]); await pg.keyboard.press('Tab'); eq('keeps the focus', await focus(), 'exit'); await pg.keyboard.press('Enter'); eq('and has the way out', await got(), ['exit']); await pg.evaluate(() => hud.set({ turn: false }));
    // what the frame costs when nothing changed, and what is written then
    const idle = await pg.evaluate(async () => {
      let w = 0; const mo = new MutationObserver((l) => (w += l.length)); mo.observe(document.querySelector('.fl-ph'), { subtree: true, childList: true, attributes: true, characterData: true });
      const o = () => ({ paused: false, cam: 'chase', camName: 'من الخلف', objective: 'سطر', tick: null, take: false, read: { ias_kt: 90, alt_ft: 1600, hdg_deg: 90, rpm: 2300, flaps: 0 }, edge: { t: 0, r: 0, b: 0, l: 0 } });
      hud.set(o()); await new Promise((r) => setTimeout(r, 60)); w = 0; const t = performance.now(); for (let i = 0; i < 20000; i++) hud.set(o()); const ms = (performance.now() - t) / 20000; await new Promise((r) => setTimeout(r, 0)); return { w, us: ms * 1000 };
    });
    eq('writes in 20000 frames where nothing changed', idle.w, 0); console.log(`set() with nothing changed: ${idle.us.toFixed(1)} µs`);
    // the map: opened, closed from inside, and how often it draws
    const draws = await pg.evaluate(async () => { const c = document.querySelector('.fl-map canvas').getContext('2d'), f = c.clearRect.bind(c); let n = 0; c.clearRect = (...a) => { n++; f(...a); };
      map.open(); n = 0; const t = performance.now(); let i = 0; while (performance.now() - t < 1500) { map.update({ x_m: i * 20, z_m: 0, hdg_deg: 90 }); i++; await new Promise((r) => setTimeout(r, 8)); } const moving = n; n = 0; const u = performance.now(); while (performance.now() - u < 500) { map.update({}); await new Promise((r) => setTimeout(r, 8)); } return { moving, still: n, px: document.querySelector('.fl-map canvas').width }; });
    if (draws.moving < 5 || draws.moving > 8) fail(`the map drew ${draws.moving} times in 1.5 s`); eq('and standing still', draws.still <= 1, true);
    await pg.click('.fl-map [data-zoom="1"]'); eq('nearer', await pg.evaluate(() => map.across_nm), 2); for (let i = 0; i < 9 && await pg.isEnabled('.fl-map [data-zoom="-1"]'); i++) await pg.click('.fl-map [data-zoom="-1"]'); eq('as far as it goes', await pg.evaluate(() => map.across_nm), 96);
    await pg.click('.fl-map [data-map-close]'); eq('closed from inside, and told', await pg.evaluate(() => [map.isOpen, shut, map.toggle(), map.isOpen, map.toggle(), shut]), [false, 1, true, true, false, 1]);
    await ctx.close(); console.log('acts done');
  }
  const b = await pw.chromium.launch(); let bad = 0; const fail = (t) => { bad++; console.log('BAD ' + t); };
  for (const state of STATES) for (const [width, height] of state === 'turn' && !has('size') ? [[390, 844], [820, 1180]] : SIZES) {
    const desktop = width >= 1300, ctx = await b.newContext({ viewport: { width, height }, isMobile: !desktop, hasTouch: !desktop, deviceScaleFactor: +arg('dpr', 1), reducedMotion: has('motion') ? 'no-preference' : 'reduce' }), pg = await ctx.newPage(), n = `${state} ${width}x${height}`;
    pg.on('pageerror', (e) => fail(`${n}: ${e}`)); pg.on('console', (m) => { if (m.type() === 'error') fail(`${n}: ${m.text()}`); });
    await pg.goto(U);
    const boxes = await pg.evaluate(async ({ data, state, seat, outside, desktop, lang, hand }) => {
      await document.fonts.ready; await Promise.all([...document.fonts].map((f) => f.load()));
      const stage = document.querySelector('.fl-stage'), out = /chase|mapout/.test(state), pic = out ? outside : seat, P = M.makeParams(data.VALUES);
      if (pic) stage.querySelector('.bg').style.backgroundImage = `url(${pic})`;
      const L = M.createLayout(P, data.CONTROLS, { variant: '2023+' }), f = M.flyFrame({ w: innerWidth, h: innerHeight, top: 0, hand, lens: true, geom: M.flyGeom(L) }), stand = L.onGlare ? M.standOf(f, L.onGlare) : null;
      const box = (z, c) => stage.insertAdjacentHTML('beforeend', `<div class="z ${c}" style="left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px"></div>`);
      if (state !== 'hidden') for (const k in f.zones) box(f.zones[k], ''); if (!out) { box(f.pfd, 'd'); box(f.mfd, 'd'); if (stand) box(stand, 'd'); }
      const acts = []; window.acts = acts;
      const hud = window.hud = M.createPlayHud({ root: stage, onAct: (a) => acts.push(a), desktop, hasFull: desktop }), map = window.map = M.createMapView({ root: stage, world: data.WORLD, P });
      const line = '<span>انعطف يساراً إلى الضلع الموازي على ارتفاع الدورة <bdi dir="ltr">1,600 ft</bdi></span>';
      hud.set({ cam: out ? 'chase' : 'cockpit', camName: out ? 'من الخلف' : 'من المقعد', aim: M.aimX(f), stand, canWalk: true, hasList: true, objective: state === 'free' ? null : line,
        tick: state === 'seat' ? 'أكّد' : null, take: state === 'seat', hidden: state === 'hidden', paused: /pause|keys/.test(state), turn: state === 'turn', mapOpen: /map/.test(state), full: false,
        read: out ? { ias_kt: 92.4, alt_ft: 1612, hdg_deg: 271.3, rpm: 2384, flaps: 10 } : null });
      if (state === 'keys') document.querySelector('.fl-ph [data-act="keys"]')?.click();
      if (/map/.test(state)) {
        map.place({ aim: out ? null : M.aimX(f), keep: [f.zones.yoke, f.zones.throttle, ...(out ? [hud.boxes().read] : [f.pfd])], soft: [f.zones.lock, f.zones.more] }); map.open();
        map.update({ x_m: state === 'map' ? 900 : 9000, z_m: state === 'map' ? 900 : -9000, hdg_deg: state === 'map' ? 90 : 47, pattern: { apt: 'XSDR', rwy: '27' }, route: state === 'map' ? null : [{ apt: 'XSDR' }, { fix: 'XNAJM', active: true }, { fix: 'XFAJR' }, { apt: 'XNKL' }] });
        if (state === 'mapout') for (let i = 0; i < 3; i++) map.zoom(-1);
        map.update({}); map.zoom(0);
      }
      if (lang === 'en') { Object.assign(M.WORDS, M.C2); M.createI18n({ roots: [document.querySelector('.fl-app')], data: { ...data, FACTS: {}, P } }).lang('en'); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); map.zoom(0); }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (state !== 'fresh') document.querySelector('.fl-ph-line').removeAttribute('data-fresh');
      return { ...hud.boxes(), ...(map.box ? { mapcard: map.box } : {}) };
    }, { data, state, seat, outside, desktop, lang: arg('lang', 'ar'), hand: arg('hand', 'left') });
    if (has('motion')) await pg.waitForTimeout(900);
    const f = path.join(out, `${state}-${width}x${height}${arg('lang', 'ar') === 'en' ? '-en' : ''}${arg('hand', 'left') === 'right' ? '-right' : ''}.png`); await pg.screenshot({ path: f }); console.log(f);
    const names = Object.keys(boxes).filter((k) => k !== 'card' && k !== 'turn');
    for (const k of names) {
      const q = boxes[k]; if (q.x < 0 || q.y < 0 || q.x + q.w > width + 0.5 || q.y + q.h > height + 0.5) fail(`${n}: ${k} leaves the stage ${JSON.stringify(q)}`);
      if (!/line|read|mapcard/.test(k) && (q.w < 43.9 || q.h < 43.9)) fail(`${n}: ${k} is ${q.w}x${q.h}`);
      for (const m of names) if (m > k) { const r = boxes[m]; if (q.x < r.x + r.w - 0.5 && r.x < q.x + q.w - 0.5 && q.y < r.y + r.h - 0.5 && r.y < q.y + q.h - 0.5) fail(`${n}: ${k} meets ${m}`); }
    }
    if (boxes.card && boxes.card.h > height) fail(`${n}: the card is taller than the stage`);
    if (has('stats')) console.log(JSON.stringify(boxes));
    await ctx.close();
  }
  if (has('acts')) await acts();
  await b.close(); srv.close(); console.log(bad ? `${bad} BAD` : 'ok'); if (bad) process.exitCode = 1;
})().catch((e) => { console.log(String(e.stack || e)); process.exit(1); });
