// The cockpit page inside the Birjis app's frame (docs/cockpit-unify-contract.md §1, §2, §4, §5) in Chromium (SwiftShader): a small host
// page holds /c172/flight/?embed=1 in an iframe and does what the app does: it waits for «ready», calls window.__ck and keeps the messages.
//   - 1180x820 (touch), a subscriber: nothing is built before show(); the first opening is the runway with the engine running, held, the
//     parking brake set, the drawer closed; the views change on the one scene (the same systems, a switch moved stays), the hint of the
//     parking brake releases it; hide() stops the frames and the sounds and pauses the flight, show() brings the scene back as it was; a
//     flight held in «استكشاف» goes on in «طيران» from where it stood; the lists over the scene; the messages view, go; the host's history
//     and the frame's address never change
//   - 390x844, 844x390, 1180x820, 1440x900: the bar's and the drawer's buttons are at least 44 px and inside the screen; «رجوع» stands in
//     the bar of a short frame and says exit; a control's card floats clear of the control that was tapped; in «طيران» a simple switch
//     gives one short line and no card; the drawer left open on a wide desktop is open again after a reload
//   - a visitor: «طيران» opens the code's box over the held scene; its link is the app's to follow (go)
//   - no WebGL, and WebGL lost while the cockpit is open: a plain message, «أعد المحاولة» and the lessons' link; the app hears lost
//   - the logbook: a free flight is in it as soon as the app hides the cockpit, the page goes away or the list opens, once, and it is the
//     same entry when it goes on after; a cockpit that never flew writes nothing; hidden before the sign-in answer, no flight starts
//   - what stands in the way of a route: the crash box and the debrief go when a view, an element or a place is asked for (and stay for the
//     cockpit as it was left), with «رجوع» in them on a short frame; the walk-around's camera comes back to the seat for a lesson's element,
//     the checklist and its steps, and a mission's walk-around opens again in «طيران»; the dark screens' words in «طيران» too; one Escape
//     closes one thing
// Stubs: /api/auth/me, /api/progress, /api/cockpit/1. Frame times under SwiftShader are not GPU numbers.
// usage: node tests/flight_embed_test.js  (FLIGHT_SITE=<dist/site>, FLIGHT_SHOTS=<dir>, EMBED_ONLY=main,sizes,visitor,lost,log,routes,pair,small)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const { PAID_ME } = require('./lib/ck_page.cjs'), { views, targets } = require('./lib/ck_drive.cjs');

const ROOT = path.dirname(__dirname), SITE = path.resolve(process.env.FLIGHT_SITE || path.join(ROOT, 'dist/site'));
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const ONLY = (process.env.EMBED_ONLY || '').split(',').filter(Boolean), runs = (b) => !ONLY.length || ONLY.includes(b);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const HOST = `<!doctype html><html lang="ar" dir="rtl"><meta name="viewport" content="width=device-width,initial-scale=1"><title>host</title><style>html,body{margin:0;block-size:100%;overflow:hidden}iframe{border:0;inline-size:100%;block-size:100%;display:block}</style>
<script>window.__msg=[];addEventListener('message',(e)=>{if(e.data&&e.data.bj==='ck')__msg.push({...e.data,own:e.source===document.getElementById('f').contentWindow})});</script><iframe id="f" src="/c172/flight/?embed=1"></iframe></html>`;
const oks = [], fails = [];
const ok = (c, m) => { (c ? oks : fails).push(m); console.log(c ? 'ok  ' : 'FAIL', m); };

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (p === '/__host') { r.writeHead(200, { 'content-type': T['.html'] }); return r.end(HOST); }
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

  async function open(w, h, touch, { paid = true, init = null, signIn = null, modes = null } = {}) {   // signIn: a promise the sign-in answer waits for
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const pg = await ctx.newPage(); pg._errs = []; pg._touch = touch; pg._tag = `${w}x${h}`;
    pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    // every page of this test: a request to another host is an error like the others (counted with the page's errors)
    pg.on('request', (q) => { const u = q.url(); if (!u.startsWith(U) && !/^(data|blob|about):/.test(u)) pg._errs.push('another host: ' + u.slice(0, 120)); });
    const json = (body, status = 200) => (r) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    await pg.route('**/api/auth/me', async (r) => { if (signIn) await signIn; return json(paid ? PAID_ME : { user: null, config: {} })(r); });
    await pg.route('**/api/progress', json({ lessons: {}, parts: [], badges: [], days: [] }));
    await pg.route('**/api/cockpit/1', paid ? json({ modes, facts: {} }) : json({ error: 'signin' }, 401));
    if (init) await pg.addInitScript(init);
    await pg.goto(U + '/__host');
    await attach(pg);
    return pg;
  }
  async function attach(pg) {
    await pg.waitForFunction(() => window.__msg.some((m) => m.ev === 'ready'), null, { timeout: 30000 });
    pg._f = await (await pg.waitForSelector('#f')).contentFrame();
  }
  const E = (pg, f, a) => pg._f.evaluate(f, a);
  const until = (pg, f, a, ms = 30000) => pg._f.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
  const state = (pg) => E(pg, () => window.__ck.state());
  const show = async (pg, r) => { await E(pg, (x) => { window.__ck.show(x); }, r); return until(pg, (x) => { const s = window.__ck.state(); return s.ready && (!x.view || s.view === x.view) && (!x.start || s.start === x.start) && (!x.mission || s.mission === x.mission); }, r, 60000); };
  const msgs = (pg, ev) => pg.evaluate((e) => window.__msg.filter((m) => !e || m.ev === e), ev);
  const press = async (pg, sel) => {   // a real tap or click at the element's centre
    const p = await E(pg, (q) => { const e = [...document.querySelectorAll(q)].find((x) => x.offsetParent); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
    if (!p) throw new Error('nothing to press: ' + sel);
    if (pg._touch) await pg.touchscreen.tap(p.x, p.y); else await pg.mouse.click(p.x, p.y);
  };
  const shot = (pg, n) => pg.screenshot({ path: path.join(SHOTS, `embed-${pg._tag}-${n}.png`) });
  const frames = (pg) => E(pg, () => window.__flight.state().frames);
  const sim = (pg) => E(pg, () => { const s = window.__sim.state(); return { x: s.x_m, z: s.z_m, alt: s.alt_ft, kias: s.kias, paused: s.paused, onGround: s.onGround, rpm: s.rpm }; });
  // the first of the ids that has a button of its own in one of the preset's views (a phone splits a panel in more views), brought
  // there; with none, its button shared with its neighbours (group: true allows it: its sheet floats by the same rule)
  async function own(pg, preset, ids, group = false) {
    const vs = (await views(pg._f)).filter((x) => x.preset === preset || x.of === preset);
    for (const kind of group ? ['one', 'group'] : ['one']) for (const v of vs) {
      await E(pg, ([p, k]) => window.__flight.camera(p, k), [v.preset, v.part || 0]); await pg.waitForTimeout(250);
      for (const id of ids) { const p = (await targets(pg._f, id)).find((x) => x.kind === kind); if (p) return { ...p, id }; }
    }
    return null;
  }
  const HOME = (pg) => pg.evaluate(() => ({ n: history.length, at: location.href }));

  // ---------------------------------------------------------------- one scene, its views, hide and show
  if (runs('main')) {
    const pg = await open(1180, 820, true), t = pg._tag;
    const h0 = await HOME(pg), a0 = await E(pg, () => ({ at: location.href, n: history.length }));
    const pre = await E(pg, () => ({ emb: document.documentElement.classList.contains('emb'), app: !!document.querySelector('.fl-app'), canvases: document.querySelectorAll('canvas').length, h1: [...document.querySelectorAll('h1, header, footer')].filter((e) => e.offsetParent).length, st: window.__ck.state() }));
    ok(pre.emb && !pre.app && !pre.canvases && !pre.h1 && !pre.st.ready && pre.st.view === null, `${t}: ready, and nothing is built or shown of the page before the first show() ${JSON.stringify(pre)}`);
    ok((await msgs(pg)).every((m) => m.own), `${t}: every message comes from the frame itself`);

    ok(await show(pg, { view: 'explore' }), `${t}: show({ view: "explore" }) opens the cockpit`);
    const s1 = await state(pg), c1 = await E(pg, () => { const F = window.__flight, o = F.sys.out; window.__keep = F.sys; return { park: F.sys.sw['ctl.park'], rpm: Math.round(o.eng.rpm), pfd: o.pwr.pfd, mfd: o.pwr.mfd, drawer: F.drawer(), leave: !!document.querySelector('[data-leave]').offsetParent }; });
    ok(s1.view === 'explore' && s1.start === 'lineup' && s1.held && !s1.mission && c1.park === 'SET' && c1.rpm > 500 && c1.pfd && c1.mfd && !c1.drawer, `${t}: the first opening: on the runway, held, engine ${c1.rpm} RPM, both screens on, parking brake ${c1.park}, the drawer closed ${JSON.stringify(s1)}`);
    ok(!c1.leave, `${t}: a tall frame has no «رجوع» in the bar (the app's own bars are there)`);
    await shot(pg, 'explore');

    // a switch moved in «استكشاف» is where it was left in «طيران»: the same systems
    await E(pg, () => window.__flight.set('nav_lights', 'ON'));
    const v0 = (await msgs(pg, 'view')).length;
    await press(pg, '.fl-views [data-view="fly"]'); await until(pg, () => window.__ck.state().view === 'fly');
    const c2 = await E(pg, () => ({ same: window.__flight.sys === window.__keep, sw: window.__flight.sys.sw['lt.nav'] ?? window.__flight.sys.sw[window.__flight.controls.controls.find((c) => c.id === 'nav_lights').state_key], held: window.__flight.held, hint: document.querySelector('.fl-shint').hidden ? '' : document.querySelector('.fl-shint').textContent }));
    const v1 = await msgs(pg, 'view');
    ok(c2.same && c2.sw === 'ON' && !c2.held && v1.length === v0 + 1 && v1[v1.length - 1].view === 'fly', `${t}: «طيران» pressed inside: the same scene and switches, the aircraft let go, the app told once (${JSON.stringify(v1.slice(-1))})`);
    ok(/فرامل الوقوف/.test(c2.hint), `${t}: the parking brake still set is said, with its button («${c2.hint}»)`);
    await shot(pg, 'fly-park');
    await press(pg, '.fl-shint [data-hint="park"]');
    ok(await until(pg, () => window.__flight.sys.sw['ctl.park'] !== 'SET' && document.querySelector('.fl-shint').hidden, null, 10000), `${t}: «حرّرها» releases it and the words go`);

    // in the air: hide() stops the drawing, the sounds and the flight; show() gives the scene back as it was
    ok(await show(pg, { view: 'fly', start: 'cruise' }), `${t}: show({ view: "fly", start: "cruise" }) moves the same scene into the air`);
    ok(await E(pg, () => window.__flight.cockpit && document.querySelectorAll('.fl-app').length === 1), `${t}: one scene, not a second one`);
    await until(pg, () => window.__flight.state().fly.world.pending === 0, null, 60000); await pg.waitForTimeout(1500);
    const m0 = await sim(pg); await pg.waitForTimeout(1500); const m1 = await sim(pg);
    ok(!m0.onGround && Math.abs(m1.x - m0.x) > 5, `${t}: it flies (${Math.round(m1.x - m0.x)} m in the wait, ${Math.round(m1.alt)} ft, ${Math.round(m1.kias)} KIAS)`);
    await E(pg, () => window.__ck.hide()); await pg.waitForTimeout(300);
    const f0 = await frames(pg), q0 = await sim(pg), r0 = await E(pg, () => { let n = 0; const raf = window.requestAnimationFrame; window.__asked = 0; window.requestAnimationFrame = (f) => { window.__asked++; return raf.call(window, f); }; window.__pads = 0; const g = navigator.getGamepads.bind(navigator); navigator.getGamepads = () => { window.__pads++; return g(); }; return n; });
    await pg.waitForTimeout(1500);
    const f1 = await frames(pg), q1 = await sim(pg), z = await E(pg, () => ({ asked: window.__asked, pads: window.__pads, audio: window.__flight.flight.audio.state(), st: window.__ck.state(), app: document.querySelectorAll('.fl-app').length }));
    ok(f1 === f0 && z.asked === r0 && z.pads === 0 && z.st.paused && z.app === 1 && q1.x === q0.x && z.st.ready, `${t}: hide(): no frame (${f1 - f0}), no gamepad read (${z.pads}), the flight paused, nothing taken away ${JSON.stringify(z.st)}`);
    ok(z.audio.paused || z.audio.ctxState !== 'running', `${t}: hide(): the sounds stop ${JSON.stringify({ ctx: z.audio.ctxState, paused: z.audio.paused })}`);
    await show(pg, { view: 'fly' }); await pg.waitForTimeout(600);
    const q2 = await sim(pg);
    ok(q2.paused && q2.x === q0.x && (await frames(pg)) > f1 && await E(pg, () => window.__flight.sys === window.__keep || window.__ck.state().start === 'cruise'), `${t}: show() again: drawing, the flight where it was and still paused`);
    await press(pg, '[data-pause]'); await until(pg, () => !window.__ck.state().paused, null, 5000);

    // held in the air and let go again: no jump
    const g0 = await sim(pg);
    await show(pg, { view: 'explore' }); await pg.waitForTimeout(200);
    const g1 = await sim(pg); await pg.waitForTimeout(1200); const g2 = await sim(pg), s3 = await state(pg);
    ok(s3.held && g2.x === g1.x && g2.alt === g1.alt && g2.rpm > 1000, `${t}: «استكشاف» in the air: the aircraft stands still where it is (${Math.round(g2.alt)} ft), its engine goes on (${Math.round(g2.rpm)} RPM)`);
    await show(pg, { view: 'fly' }); await pg.waitForTimeout(700); const g3 = await sim(pg);
    ok(g3.x !== g2.x && Math.abs(g3.alt - g2.alt) < 25 && Math.abs(g3.kias - g2.kias) < 5 && Math.abs(g3.alt - g0.alt) < 60, `${t}: back in «طيران» it goes on from there: ${Math.round(g2.alt)} → ${Math.round(g3.alt)} ft, ${Math.round(g2.kias)} → ${Math.round(g3.kias)} KIAS`);

    // the lists over the held scene, one screen of the route
    await show(pg, { screen: 'scenarios' }); await until(pg, () => window.__flight.over() === 'scenarios', null, 5000);
    const o1 = await E(pg, () => ({ over: window.__flight.over(), held: window.__flight.held, cards: [...document.querySelectorAll('.fl-over h2, .fl-over h3')].map((e) => e.textContent.trim()), view: window.__ck.state().view }));
    ok(o1.over === 'scenarios' && o1.held && ['المهمات', 'تشغيل من الصفر', 'طيران حر', 'دفتر الطيار'].every((x) => o1.cards.some((y) => y.includes(x))), `${t}: show({ screen: "scenarios" }): the list over the held scene ${JSON.stringify(o1.cards)}`);
    await shot(pg, 'scenarios');
    await pg.keyboard.press('Escape');
    ok(await until(pg, () => !window.__flight.over() && !window.__flight.held, null, 5000), `${t}: Escape closes it and the flight goes on`);
    // a locked mission says what opens it, over the flight as it is; the first one opens on the same scene
    await show(pg, { mission: 'm9_full' }); await until(pg, () => window.__flight.over() === 'missions', null, 5000);
    const ml = await state(pg);
    ok(!ml.mission && ml.start === 'cruise' && await E(pg, () => window.__flight.over() === 'missions'), `${t}: show() of a mission still locked: the list of the missions, the flight kept ${JSON.stringify(ml)}`);
    await pg.keyboard.press('Escape');
    ok(await show(pg, { view: 'fly', mission: 'm0_walkaround' }) && await E(pg, () => document.querySelectorAll('.fl-app').length === 1), `${t}: show({ mission: "m0_walkaround" }) starts it on the same scene ${JSON.stringify(await state(pg))}`);

    // the cold aircraft: the list of what lights the screens, «أرني» frames the first of it
    await show(pg, { view: 'explore', start: 'ramp_cold' }); await pg.waitForTimeout(500);
    const d = await E(pg, () => { const e = document.querySelector('.fl-shint'); return { on: !e.hidden, n: e.querySelectorAll('li').length, text: e.textContent.slice(0, 60), dark: !window.__flight.sys.out.pwr.pfd && !window.__flight.sys.out.pwr.mfd }; });
    ok(d.on && d.n >= 2 && d.dark, `${t}: «تشغيل من الصفر»: both screens dark, the words say what to turn on (${d.n} steps: «${d.text}…»)`);
    await shot(pg, 'cold');
    await press(pg, '.fl-shint .btn');
    ok(await until(pg, () => window.__flight.state().highlights && Object.values(window.__flight.state().highlights).some((x) => x && x.length) && window.__flight.state().preset !== 'eye', null, 10000), `${t}: «أرني» brings the switches near and lights them`);

    // the calls that change no scene
    const th = await E(pg, () => { window.__ck.theme('light'); const l = document.documentElement.dataset.theme; window.__ck.theme('dark'); return [l, document.documentElement.dataset.theme, window.__ck.lang('en'), document.querySelector('.fl-app').lang, window.__ck.lang('ar'), document.querySelector('.fl-app').lang, document.documentElement.lang]; });
    ok(th.join() === 'light,dark,en,en,ar,ar,ar', `${t}: theme() marks the page, lang("en") puts the cockpit in English and lang("ar") back (${th.join()}); the words: tests/flight_i18n_test.js`);
    const h1 = await HOME(pg), a1 = await E(pg, () => ({ at: location.href, n: history.length }));
    ok(JSON.stringify(h0) === JSON.stringify(h1) && JSON.stringify(a0) === JSON.stringify(a1), `${t}: neither the host's history nor the frame's address moved (${h1.n} entries)`);
    ok(!pg._errs.length, `${t}: no console or page error, no request to another host ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();
  }

  // ---------------------------------------------------------------- the sizes: buttons, «رجوع», the floating card, the short line, the drawer
  if (runs('sizes')) for (const [w, h, touch] of [[390, 844, true], [844, 390, true], [1180, 820, true], [1440, 900, false]]) {
    const pg = await open(w, h, touch), t = pg._tag; await show(pg, { view: 'explore' }); await pg.waitForTimeout(400);
    const small = (root) => E(pg, (q) => [...document.querySelectorAll(`${q} :is(button,select,a[href])`)].filter((e) => e.offsetParent && !e.closest('.fl-hitlayer')).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height), out: r.left < -1 || r.right > innerWidth + 1, cut: e.scrollWidth > e.clientWidth + 1 }; }).filter((x) => x.w < 44 || x.h < 44 || x.out || x.cut), root);
    for (const v of ['explore', 'fly']) { await show(pg, { view: v }); await pg.waitForTimeout(150); const x = await small('.fl-bar'); ok(!x.length, `${t} ${v}: the bar's buttons are at least 44 px, whole and inside the screen ${JSON.stringify(x.slice(0, 4))}`); }
    await show(pg, { view: 'explore' });
    await press(pg, '[data-panel]'); await until(pg, () => window.__flight.drawer(), null, 5000); await pg.waitForTimeout(300);
    const x = await small('.fl-panel'), g = await E(pg, () => { const p = document.querySelector('.fl-panel').getBoundingClientRect(), s = document.querySelector('.fl-stage').getBoundingClientRect(); return { w: p.width / innerWidth, px: p.width, h: p.height / innerHeight, apart: s.right <= p.left + 1 || s.bottom <= p.top + 1, sw: document.querySelector('.fl-panel').scrollWidth - document.querySelector('.fl-panel').clientWidth }; });
    ok(!x.length && g.sw <= 0, `${t}: the drawer's buttons too, and it does not scroll sideways ${JSON.stringify(x.slice(0, 4))}`);
    ok(g.apart && (w > h ? g.w <= 0.2501 && g.px <= 340.5 : g.h <= 0.4501), `${t}: the drawer takes ${Math.round((w > h ? g.w : g.h) * 100)} % beside the scene, not over it`);
    await shot(pg, 'drawer');
    if (!touch) {   // a wide desktop keeps the drawer as it was left
      await pg.evaluate(() => { window.__msg = []; document.getElementById('f').contentWindow.location.reload(); }); await pg.waitForTimeout(300); await attach(pg); await show(pg, { view: 'explore' });
      ok(await E(pg, () => window.__flight.drawer()), `${t}: left open, the drawer is open again after a reload`);
    }
    await press(pg, '[data-panel]'); await until(pg, () => !window.__flight.drawer(), null, 5000);

    // a control tapped with the drawer closed: its card floats clear of it, inside the scene
    const bad = [], was = await E(pg, () => window.__flight.sys.serialize()); let n = 0;
    for (const [preset, ids] of [['switches', ['master_bat', 'stby_batt']], ['switches', ['pitot_heat', 'beacon', 'strobe']], ['pedestal', ['flaps', 'trim', 'throttle', 'mixture']], ['fuel', ['fuel_selector', 'fuel_shutoff']], ['pfd', ['softkey_2', 'softkey_6', 'clr']], ['mfd', ['mfd_ent', 'mfd_clr', 'mfd_menu']]]) {
      const p = await own(pg, preset, ids, true), id = p && p.id; if (!p) { bad.push(`${preset}: none of ${ids.join(', ')} has a button of its own`); continue; }
      if (touch) await pg.touchscreen.tap(p.x, p.y); else await pg.mouse.click(p.x, p.y);
      await pg.waitForTimeout(300);
      const q = await E(pg, (i) => { const L = document.querySelector('.fl-hitlayer').getBoundingClientRect(), c = [...document.querySelectorAll('.fl-dock :is(.fl-card,.fl-sheet)')].find((e) => e.offsetParent); if (!c) return null; const r = c.getBoundingClientRect(), k = window.__flight.rects().filter((y) => y.id === i && y.visible).map((y) => ({ l: L.left + y.x, t: L.top + y.y, r: L.left + y.x + y.w, b: L.top + y.y + y.h }));
        return { over: k.some((y) => y.l < r.right - 1 && r.left + 1 < y.r && y.t < r.bottom - 1 && r.top + 1 < y.b), inside: r.left >= L.left - 1 && r.right <= L.right + 1 && r.top >= L.top - 1 && r.bottom <= L.bottom + 1, close: !!c.querySelector('[data-close]') }; }, id);
      n++;
      if (!q) bad.push(`${id}: no card`); else if (q.over || !q.inside || !q.close) bad.push(`${id}: ${JSON.stringify(q)}`);
      if (preset === 'pedestal') await shot(pg, 'card');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(80);
      if (await E(pg, () => !!window.__flight.state().sheet || window.__flight.state().card != null)) await pg.keyboard.press('Escape');
    }
    ok(n === 6 && !bad.length, `${t}: ${n} controls tapped with the drawer closed: each card inside the scene, clear of its control ${bad.join('; ')}`);

    await E(pg, (s) => window.__flight.sys.restore(s), was);   // the switches as they were before those taps
    // «طيران»: a simple switch moves and gives one short line, no card
    await show(pg, { view: 'fly' }); const l = await own(pg, 'switches', ['pitot_heat', 'nav_lights', 'strobe', 'beacon', 'land', 'taxi', 'fuel_pump']) || await own(pg, 'switches', ['elt', 'parking_brake']) || await own(pg, 'pedestal', ['parking_brake', 'fuel_shutoff']);
    if (l) {
      const key = await E(pg, (i) => window.__flight.controls.controls.find((y) => y.id === i).state_key, l.id), v0 = await E(pg, (k) => window.__flight.sys.sw[k], key);
      if (touch) await pg.touchscreen.tap(l.x, l.y); else await pg.mouse.click(l.x, l.y); await pg.waitForTimeout(250);
      const r = await E(pg, (k) => ({ v: window.__flight.sys.sw[k], card: window.__flight.state().card, sheet: window.__flight.state().sheet, line: document.querySelector('.fl-toast').textContent, on: document.querySelector('.fl-toast').hasAttribute('data-on') }), key);
      ok(r.v !== v0 && r.card == null && !(r.sheet && r.sheet.length) && r.on && r.line.length > 3 && r.line.length < 80, `${t} fly: ${l.id} ${v0} → ${r.v}: one short line («${r.line}»), no card`);
    } else ok(false, `${t} fly: no simple switch has its own button in the switches' view`);
    await shot(pg, 'fly-line');

    // the way out stands in the bar of a short frame only
    const lv = await E(pg, () => { const e = document.querySelector('[data-leave]'); return e.offsetParent ? e.textContent.trim() : ''; });
    if (h <= 480) {
      ok(/رجوع/.test(lv), `${t}: «رجوع» in the bar of a short frame («${lv}»)`);
      await press(pg, '[data-leave]'); await pg.waitForTimeout(150);
      ok((await msgs(pg, 'exit')).length === 1 && (await state(pg)).ready, `${t}: it says exit to the app and leaves the scene as it is`);
    } else console.log(`note ${t}: the bar's way out: ${lv ? `«${lv}»` : 'not shown'}`);
    ok(!pg._errs.length, `${t}: no console or page error, no request to another host ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();
  }

  // ---------------------------------------------------------------- a visitor: the held cockpit is open, flying needs the code
  if (runs('visitor')) {
    const pg = await open(390, 844, true, { paid: false }), t = 'visitor';
    await show(pg, { view: 'explore' });
    await press(pg, '.fl-views [data-view="fly"]'); await until(pg, () => window.__flight.over() === 'lock', null, 10000);
    const v = await E(pg, () => ({ over: window.__flight.over(), view: window.__ck.state().view, a: (document.querySelector('.fl-over .locked a') || {}).textContent, href: (document.querySelector('.fl-over .locked a') || document.createElement('a')).getAttribute('href') }));
    ok(v.over === 'lock' && v.view === 'explore' && /كود/.test(v.a || ''), `${t}: «طيران» opens the code's box over the held cockpit ${JSON.stringify(v)}`);
    await shot(pg, 'visitor');
    await press(pg, '.fl-over .locked a'); await pg.waitForTimeout(300);
    const g = await msgs(pg, 'go');
    ok(g.length === 1 && g[0].to === v.href && /\/c172\/flight\//.test(pg._f.url()), `${t}: its link is the app's to follow (${JSON.stringify(g)}), the frame stays`);
    ok(!(await msgs(pg, 'view')).length, `${t}: the app's tab is not marked «طيران»`);
    ok(!pg._errs.filter((x) => !/401/.test(x)).length, `${t}: no console or page error, no request to another host ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();
  }

  // ---------------------------------------------------------------- the free flight's way into the logbook, whatever way the student goes
  if (runs('log')) {
    const pg = await open(844, 390, true), t = 'logbook';
    const book = () => E(pg, () => { const l = window.__flight.mission.logbook(), f = l.summary.missions.free || {}; return { n: l.summary.total.n, free: f.n || 0, air: l.summary.total.air_h, hobbs: l.summary.total.hobbs_h, land: l.summary.total.landings, rows: l.entries.length, last: l.entries.length ? l.entries[l.entries.length - 1].air_h : null }; });
    const hide = () => E(pg, () => { window.__ck.hide(); });
    // s seconds of flight at once (the steps the frames would make), then a frame that sees them
    const flyOn = async (s) => { await E(pg, (n) => { window.__sim.pause(); window.__sim.step(120 * n); window.__sim.resume(); window.__t0 = window.__sim.state().t; }, s); await until(pg, () => window.__sim.state().t > window.__t0, null, 15000); };
    const same = (a, b) => a.n === b.n && a.rows === b.rows && a.air === b.air && a.hobbs === b.hobbs;
    const say = (b) => `${b.n} flight(s), ${b.rows} row(s), ${b.air} h in the air, ${b.hobbs} h of the meter`;
    await show(pg, { view: 'explore' }); await pg.waitForTimeout(1500); await hide();
    ok((await book()).n === 0, `${t}: a cockpit looked at and left writes nothing`);

    await show(pg, { view: 'fly', start: 'cruise' }); await flyOn(60); await hide();
    const b1 = await book();
    ok(b1.n === 1 && b1.free === 1 && b1.rows === 1 && b1.air >= 0.016 && b1.hobbs >= 0.016, `${t}: hide() in a free flight: ${say(b1)}`);
    await show(pg, { view: 'explore' }); await pg.waitForTimeout(400); await hide();
    const b2 = await book();
    ok(same(b1, b2), `${t}: back in «استكشاف» and hidden again: the same (${say(b2)})`);

    await show(pg, { view: 'fly' }); await until(pg, () => window.__ck.state().paused, null, 3000); await press(pg, '[data-pause]'); await until(pg, () => !window.__ck.state().paused, null, 5000);
    await flyOn(120);
    await show(pg, { screen: 'logbook' }); await until(pg, () => window.__flight.over() === 'logbook', null, 5000);
    const b3 = await book(), seen = await E(pg, () => (document.querySelector('.fl-over-body').innerText || '').replace(/\s+/g, ' '));
    ok(b3.n === 1 && b3.free === 1 && b3.rows === 1 && b3.air >= b1.air + 0.033 && b3.last === b3.air, `${t}: it goes on after, and the list opened over it has it whole, still one flight: ${say(b3)}`);
    ok(!/لم تطر بعد/.test(seen) && /طيران حر/.test(seen), `${t}: the list shows it («${seen.slice(0, 90)}…»)`);
    await pg.keyboard.press('Escape'); await until(pg, () => !window.__flight.over(), null, 5000);

    // the page goes away in the middle of the flight (the app's own reload, a tab closed)
    await flyOn(60);
    await pg.evaluate(() => { window.__msg = []; document.getElementById('f').contentWindow.location.reload(); }); await pg.waitForTimeout(300); await attach(pg);
    const b4 = await book();
    ok(b4.n === 1 && b4.rows === 1 && b4.air >= b3.air + 0.016, `${t}: the page closed in flight: ${say(b4)}`);
    // a new flight is a second one; another start ends it, once
    await show(pg, { view: 'fly', start: 'cruise' }); await flyOn(30); await hide();
    const b5 = await book();
    await show(pg, { view: 'fly', start: 'final' }); const b6 = await book();
    ok(b5.n === 2 && b5.rows === 2 && same(b5, b6), `${t}: the next flight is its own row, and a new start after it was written adds nothing (${say(b6)})`);
    ok(!pg._errs.length, `${t}: no console or page error ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();

    // left before the sign-in answer: the flight that waited for it does not start behind another section
    let answer; const late = await open(844, 390, true, { signIn: new Promise((f) => { answer = f; }) });
    await E(late, () => { window.__ck.show({ view: 'fly' }); }); await until(late, () => window.__ck.state().ready, null, 60000);
    const l0 = await state(late); await E(late, () => { window.__ck.hide(); }); const f0 = await frames(late);
    answer(); await until(late, () => window.__flight.paid, null, 10000); await late.waitForTimeout(1200);
    const l1 = await state(late), f1 = await frames(late);
    ok(l0.view === 'explore' && l1.view === 'explore' && l1.held && f1 === f0, `hidden before the sign-in answer: no flight starts out of sight (${l1.view}, held ${l1.held}, ${f1 - f0} frames)`);
    ok(await show(late, { view: 'fly' }) && !(await state(late)).held, 'asked again after it: the flight opens');
    ok(!late._errs.length, `the late answer: no console or page error ${late._errs.slice(0, 3).join(' | ')}`);
    await late.context().close();
  }

  // ---------------------------------------------------------------- what is asked for is what shows
  if (runs('routes')) {
    const step = (id, i) => ({ panels: ['nxi', 'classic'], hotspots: { nxi: id, classic: id }, phase_ar: 'مرحلة تجريبية', step_ar: `خطوة تجريبية ${i + 1}`, step_en: `Placeholder step ${i + 1}` });   // no real words here
    const pg = await open(844, 390, true, { modes: { checklist: ['fuel_selector', 'flap_lever_indicator', 'ignition_switch'].map(step) } }), t = pg._tag;
    const now = () => E(pg, () => { const F = window.__flight, s = window.__ck.state(), on = (q) => { const e = document.querySelector(q); return !!e && !e.hidden && e.getClientRects().length > 0; };
      return { view: s.view, start: s.start, mission: s.mission, held: s.held, paused: s.paused, crash: on('.fl-crash'), db: on('.fl-debrief'), bar: !document.querySelector('.fl-bar').inert, card: F.state().card, cam: F.state().fly.cam, walk: !!(F.walk && F.walk.isOpen), over: F.over(), drawer: F.drawer(), preset: F.state().preset, rpm: Math.round(F.sys.out.eng.rpm), hint: on('.fl-shint') ? document.querySelector('.fl-shint').textContent : '' }; });
    const clear = (x) => !x.crash && !x.db && x.bar && !x.paused;
    const out = async (box) => {   // «رجوع» of the box, whole, 44 px at least, and it says exit
      const n = (await msgs(pg, 'exit')).length, b = await E(pg, (q) => { const e = document.querySelector(q + ' [data-wayout]'); if (!e || !e.offsetParent) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height), in: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, box);
      if (b) { await press(pg, box + ' [data-wayout]'); await pg.waitForTimeout(150); }
      ok(b && b.t === 'رجوع' && b.w >= 44 && b.h >= 44 && b.in && (await msgs(pg, 'exit')).length === n + 1, `${t}: «رجوع» in ${box}, over a bar that is not to be touched: the app hears exit ${JSON.stringify(b)}`);
    };
    // ---- a crash
    const crash = async () => { await show(pg, { view: 'fly', start: 'cruise' }); await E(pg, () => window.__sim.setState({ agl_ft: 30, roll: 80, kias: 90 })); return until(pg, () => window.__flight.state().fly.crash, null, 60000); };
    ok(await crash(), `${t}: a crash in the free flight`); await pg.waitForTimeout(200); await shot(pg, 'crash');
    await out('.fl-crash');
    await E(pg, () => window.__ck.hide()); await show(pg, {}); const k0 = await now(); await show(pg, { view: 'fly' }); const k1 = await now();
    ok(k0.crash && k1.crash && k1.view === 'fly', `${t}: the cockpit as it was left still says the crash`);
    await show(pg, { screen: 'scenarios' }); await until(pg, () => window.__flight.over() === 'scenarios', null, 5000);
    const kl = await E(pg, () => { const e = document.querySelector('.fl-over'), r = e.getBoundingClientRect(); return { top: e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)), inert: !!e.closest('[inert]'), n: e.querySelectorAll('button').length }; });
    ok(kl.top && !kl.inert && kl.n > 3, `${t}: a list asked for after the crash lies over its box and can be used ${JSON.stringify(kl)}`); await pg.keyboard.press('Escape');
    await E(pg, () => window.__ck.hide()); await show(pg, { view: 'explore', hl: ['flap_lever_indicator'] }); await pg.waitForTimeout(500);
    const k2 = await now(); await shot(pg, 'crash-lesson');
    ok(clear(k2) && k2.view === 'explore' && k2.held && k2.card === 'flaps' && k2.rpm > 500, `${t}: a lesson's element after the crash: the held cockpit with its card, no box over it ${JSON.stringify(k2)}`);
    await crash(); await show(pg, { view: 'check' }); const k3 = await now();
    ok(clear(k3) && k3.view === 'check' && k3.drawer, `${t}: the checklist after a crash: no box over it ${JSON.stringify(k3)}`);

    // a pulled breaker has a mark of its own on its tile: neither pulling it nor pushing it in there is the box's way out
    const cb = await own(pg, 'switches', ['cb_ess_pfd'], true), tile = '.fl-sheet .fl-tile[data-id="cb_ess_pfd"]', cbs = [], x0 = (await msgs(pg, 'exit')).length;
    if (cb) { await pg.touchscreen.tap(cb.x, cb.y); await until(pg, (q) => document.querySelector(q), tile, 5000); for (let i = 0; i < 2; i++) { await press(pg, tile); await pg.waitForTimeout(300); cbs.push(await E(pg, () => window.__flight.sys.sw['cb.ess_pfd'])); } }
    const x1 = (await msgs(pg, 'exit')).length;
    ok(cbs.join() === 'OUT,IN' && x1 === x0, `${t}: a breaker pulled and pushed in on its tile (${cbs.join(', ')}): no exit said (${x1 - x0})`);

    // the read-out of a knob's sheet is seen on a tall frame too, where the box's button is not: the two are not to share a class
    await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(600);
    await show(pg, { view: 'explore' }); const kn = await own(pg, 'pfd', ['pfd_hdg'], true), sec = '.fl-sheet .fl-sec[data-id="pfd_hdg"] output';
    if (kn) { await pg.touchscreen.tap(kn.x, kn.y); await until(pg, (q) => document.querySelector(q), sec, 5000); }
    const vo = await E(pg, (q) => { const e = document.querySelector(q), r = e && e.getBoundingClientRect(); return e && { text: e.textContent, w: Math.round(r.width), h: Math.round(r.height) }; }, sec);
    ok(vo && vo.w > 0 && vo.h > 0 && !!vo.text, `390x844: the value on a knob's sheet is seen ${JSON.stringify(vo)}`);
    await pg.setViewportSize({ width: 844, height: 390 }); await pg.waitForTimeout(600);

    // ---- a mission's walk-around: a look at «استكشاف» and back; then its debrief
    const walk = (on) => until(pg, (o) => !!(window.__flight.walk && window.__flight.walk.isOpen) === o, on, 15000);
    await show(pg, { view: 'fly', mission: 'm0_walkaround' }); ok(await walk(true), `${t}: the walk-around mission opens outside`);
    await press(pg, '.fl-views [data-view="explore"]'); await pg.waitForTimeout(300); const w0 = await now(), w0t = await E(pg, () => { const e = document.querySelector('.fl-toast'); return e.hasAttribute('data-on') ? e.textContent : ''; });
    await press(pg, '.fl-views [data-view="fly"]'); const back = await walk(true), w1 = await now();
    ok(!w0.walk && w0.cam === 'cockpit' && !/لم تكتمل/.test(w0t) && back && w1.view === 'fly' && w1.cam === 'chase' && w1.mission === 'm0_walkaround', `${t}: «استكشاف» goes to the seat («${w0t}»), «طيران» back to the walk-around ${JSON.stringify(w1)}`);
    await E(pg, () => { const M = window.__flight.mission, s = M.state().walk; for (const a of ['cabin', 'tail', 'wing_r', 'nose', 'wing_l']) M.walk(a); for (const c of s.covers) M.fix(c); M.board(); });
    ok(await until(pg, () => window.__flight.mission.debrief() && window.__flight.mission.debrief().open, null, 15000), `${t}: the mission's debrief`); await pg.waitForTimeout(200);
    await shot(pg, 'debrief-self'); await out('.fl-debrief');
    await E(pg, () => window.__flight.mission.rate('ok')); await pg.waitForTimeout(200); await out('.fl-debrief'); await shot(pg, 'debrief');
    await E(pg, () => window.__ck.hide()); await show(pg, {}); ok((await now()).db, `${t}: left and come back as it was: the debrief is still there`);
    await show(pg, { view: 'explore' }); const d1 = await now();
    ok(clear(d1) && d1.view === 'explore' && d1.held && !d1.mission, `${t}: «استكشاف» asked for after a debrief: the cockpit, no box over it ${JSON.stringify(d1)}`);

    // ---- the cold aircraft in «طيران»: what lights the screens is said there too
    await show(pg, { view: 'check', start: 'ramp_cold' }); await pg.waitForTimeout(300); await E(pg, () => window.__ck.hide());
    await show(pg, { view: 'fly' }); await pg.waitForTimeout(700); const c0 = await now(); await shot(pg, 'fly-cold');
    ok(c0.view === 'fly' && !c0.paused && c0.start === 'ramp_cold' && /الشاشتان مطفأتان/.test(c0.hint), `${t}: «طيران» with both screens dark says how to light them («${c0.hint.slice(0, 60)}…»)`);
    if (c0.hint) { await press(pg, '.fl-shint .btn'); ok(await until(pg, () => { const h = window.__flight.state().highlights; return h && Object.values(h).some((x) => x && x.length) && window.__flight.state().preset !== 'eye' && document.querySelector('.fl-shint').hidden; }, null, 10000), `${t}: «أرني» in «طيران» brings the switches near and lights them, the words out of their way`); await pg.waitForTimeout(600); await shot(pg, 'fly-cold-show'); }

    // ---- the walk-around open, and something of the seat asked for
    const walkIn = async (v) => { await show(pg, { view: v }); await E(pg, () => window.__flight.walk.open()); await walk(true); };
    await walkIn('explore'); await show(pg, { view: 'explore', hl: ['flap_lever_indicator'] }); await pg.waitForTimeout(500); const e0 = await now();
    ok(!e0.walk && e0.cam === 'cockpit' && e0.card === 'flaps', `${t}: a lesson's element during the walk-around: from the seat ${JSON.stringify(e0)}`);
    await walkIn('explore'); await press(pg, '.fl-views [data-view="check"]'); await pg.waitForTimeout(400); const e1 = await now();
    ok(!e1.walk && e1.cam === 'cockpit' && e1.view === 'check', `${t}: «قائمة الفحص» during the walk-around: from the seat ${JSON.stringify(e1)}`);
    await walkIn('check'); if (!(await now()).drawer) { await press(pg, '[data-panel]'); await until(pg, () => window.__flight.drawer(), null, 5000); }
    await press(pg, '.fl-modebox [data-ck-next]'); await pg.waitForTimeout(400); const e2 = await now();
    ok(!e2.walk && e2.cam === 'cockpit', `${t}: the checklist's next step during the walk-around: from the seat ${JSON.stringify(e2)}`);

    // ---- one Escape, one thing
    await show(pg, { view: 'fly', start: 'cruise' }); if (!(await now()).drawer) { await press(pg, '[data-panel]'); await until(pg, () => window.__flight.drawer(), null, 5000); }
    const sheet = () => E(pg, () => [...document.querySelectorAll('.fl-ctl-sheet')].some((x) => !x.hidden));
    await E(pg, () => { window.__flight.flight.controls.openSheet(); document.activeElement.blur(); }); const m0 = await sheet();
    await pg.keyboard.press('Escape'); const m1 = { sheet: await sheet(), drawer: (await now()).drawer }; await pg.keyboard.press('Escape'); const m2 = (await now()).drawer;
    ok(m0 && !m1.sheet && m1.drawer && !m2, `${t}: Escape closes the mixture's sheet, then the drawer under it (${JSON.stringify([m0, m1, m2])})`);
    ok(!pg._errs.length, `${t}: no console or page error ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();
  }

  // ---- small upright phones (the second review: SCR-1 … SCR-5)
  if (runs('small')) for (const [w, h] of [[360, 584], [390, 607]]) {
    // steps of no meaning, as long as the real ones (one or two lines on a phone), each with elements to go to
    const checklist = ['ignition_switch', 'electrical_switches', 'avionics_switch', 'fuel_selector', 'flap_lever_indicator'].map((id, i) => ({ panels: ['nxi', '172np'], hotspots: [id], phase_ar: 'مرحلة تجريبية', phase_en: 'Placeholder phase', step_ar: `خطوة تجريبية رقم ${i} بكلام بديل يأخذ سطرين على الهاتف، ثم انتظر`, step_en: `Placeholder step number ${i} in other words that take two lines on a phone, then wait` }));
    const pg = await open(w, h, true, { modes: { checklist } }), t = pg._tag;
    const step = () => E(pg, () => { const p = document.querySelector('.fl-panel').getBoundingClientRect(), b = document.querySelector('.fl-ckbar').getBoundingClientRect(), at = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return Math.round(100 * Math.max(0, Math.min(r.bottom, b.top) - Math.max(r.top, p.top)) / r.height); }; return { step: at('.fl-ckstep'), tick: at('.fl-tick'), bar: Math.round(b.height), i: window.__flight.state().mode.check.i }; });
    for (const lang of ['ar', 'en']) {
      await E(pg, (l) => window.__ck.lang(l), lang);
      await show(pg, { view: 'explore', start: 'ramp_run' }); await press(pg, '.fl-views [data-view="check"]'); await pg.waitForTimeout(500);
      const all = [await step()]; for (let i = 0; i < 3; i++) { await press(pg, '[data-ck-next]'); await pg.waitForTimeout(250); all.push(await step()); }
      ok(all.every((x) => x.step === 100 && x.tick === 100 && x.bar < 64), `${t} ${lang}: the step's sentence and its line are whole over its buttons, at the start and after «التالي» ${JSON.stringify(all)}`);
      await pg.screenshot({ path: path.join(SHOTS, `embed-small-${w}-${lang}-check.png`) });
    }
    await E(pg, () => window.__ck.lang('ar'));
    // the dark screens' words: short on a low stage, gone when one screen is lit, and what is left is said once the engine runs
    await show(pg, { view: 'fly', start: 'ramp_cold' }); await pg.waitForTimeout(500);
    const hint = () => E(pg, () => { const e = document.querySelector('.fl-shint'), r = e.getBoundingClientRect(), over = [...document.querySelectorAll('.fl-ctl [data-box]')].filter((x) => x.offsetParent).filter((x) => { const b = x.getBoundingClientRect(); return !e.hidden && Math.min(r.right, b.right) - Math.max(r.left, b.left) > 1 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 1; }).map((x) => x.dataset.box); return { kind: e.hidden ? null : e.dataset.kind, spill: e.scrollWidth - e.clientWidth, over, text: e.innerText.slice(0, 50) }; });
    const h0 = await hint(); await pg.screenshot({ path: path.join(SHOTS, `embed-small-${w}-dark.png`) });
    ok(h0.kind === 'dark' && h0.spill <= 0 && !h0.over.length, `${t}: the dark screens' words keep off the controls and inside their box ${JSON.stringify(h0)}`);
    await E(pg, () => { const s = window.__flight; s.set('stby_batt', 'ARM'); s.set('master_bat', 'ON'); s.set('master_alt', 'ON'); });
    ok(await until(pg, () => window.__flight.sys.out.pwr.pfd && document.querySelector('.fl-shint').hidden, null, 30000), `${t}: they go when the first screen is lit`);
    // «أرني» then the list: only the step's own elements are lit
    await show(pg, { view: 'check', start: 'ramp_cold' }); await E(pg, () => window.__flight.drawer(false)); await pg.waitForTimeout(400);
    const did = await E(pg, () => { const e = document.querySelector('.fl-shint:not([hidden]) .btn'); if (e) e.click(); return !!e; }); await E(pg, () => window.__flight.drawer(true)); await pg.waitForTimeout(300);
    const l0 = await E(pg, () => (window.__flight.state().highlights.select || []).length); await press(pg, '[data-ck-next]'); await pg.waitForTimeout(250); const l1 = await E(pg, () => (window.__flight.state().highlights.select || []).length);
    ok(did && l0 > 2 && l1 === 0, `${t}: the next step puts out what «أرني» lit (${l0} then ${l1})`);
    // «طيران» with the drawer open: the controls stepped aside, so the PFD stands in the middle
    await show(pg, { view: 'fly', start: 'cruise' }); await E(pg, () => window.__flight.drawer(true)); await pg.waitForTimeout(500);
    const f = await E(pg, () => { const c = window.__flight; return { tucked: c.flight.controls.tucked, x: c.rig.fly.pfd.x + c.rig.fly.pfd.w / 2, w: c.rig.viewport.w }; });
    ok(!f.tucked || Math.abs(f.x - f.w / 2) < f.w * 0.1, `${t}: the drawer open in «طيران»: the PFD in the middle ${JSON.stringify(f)}`);
    ok(!pg._errs.length, `${t}: no error ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();
  }

  // ---------------------------------------------------------------- no WebGL, and WebGL lost
  // ---- one thing at a time over the scene, and whose pause it is (the second review: SC-1 … SC-4)
  if (runs('pair')) {
    const pg = await open(390, 844, true), T0 = pg._tag;
    const seen = () => E(pg, () => { const v = (q) => [...document.querySelectorAll(q)].some((e) => e.offsetParent && !e.closest('[hidden]')), F = window.__flight; return { mix: v('.fl-ctl-sheet'), box: v('.fl-dock .fl-card') || v('.fl-dock .fl-sheet'), room: document.querySelector('.fl-dock').dataset.room || null, paused: window.__sim.loop ? window.__sim.loop.paused : null, held: F.held, toast: [...document.querySelectorAll('.fl-toast,.fl-toasts>*')].map((e) => e.textContent).join(' ') }; });
    await show(pg, { view: 'fly', start: 'cruise' });
    await press(pg, '[data-act="more"]'); const a1 = await seen();
    // the sheet itself is there to be used: its slider, the parking brake and its close answer at their middles
    const use = await E(pg, () => { const d = document.querySelector('.fl-dock'), hit = (q) => { const e = d.querySelector('.fl-ctl-sheet ' + q); if (!e) return `no ${q}`; const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h && (e.contains(h) || h.contains(e)) && r.width > 20 ? '' : `${q} ${Math.round(r.width)}x${Math.round(r.height)}`; }; return { room: d.dataset.room || null, bad: ['input', '[data-close]', 'button:not([data-close])'].map(hit).filter(Boolean) }; });
    ok(use.room && !use.bad.length, `${T0}: the mixture's sheet can be used ${JSON.stringify(use)}`);
    await E(pg, () => { const h = [...document.querySelectorAll('.fl-hit')].find((x) => x.offsetParent && x.dataset.ids.split(' ').length > 1) || document.querySelector('.fl-hit'); h.click(); }); const a2 = await seen();
    ok(a1.mix && !a2.mix && a2.box && !a2.room, `${T0}: a control's sheet closes the mixture's and takes its own place ${JSON.stringify([a1, a2])}`);
    await show(pg, { view: 'fly', start: 'ramp_cold' }); await press(pg, '[data-act="more"]');
    const there = await E(pg, () => { const x = document.querySelector('.fl-shint .btn'); if (x) x.click(); return !!x; }); const b1 = await seen();
    ok(there && !b1.mix, `${T0}: «أرني» of the dark screens closes the mixture's sheet`);
    await show(pg, { view: 'fly', start: 'cruise' }); await E(pg, () => window.__ck.hide()); await show(pg, { view: 'explore', hl: ['flap_lever_indicator'] }); await press(pg, '.fl-views [data-view="fly"]');
    const c1 = await E(pg, () => ({ held: window.__flight.held, chip: document.querySelector('.fl-app').innerText.includes('متوقّف مؤقتاً') }));
    ok(!c1.held && !c1.chip, `${T0}: a flight paused by leaving goes on with «طيران» ${JSON.stringify(c1)}`);
    await press(pg, '[data-pause]'); await press(pg, '.fl-views [data-view="explore"]'); await press(pg, '.fl-views [data-view="fly"]');
    ok(await E(pg, () => document.querySelector('.fl-app').innerText.includes('متوقّف مؤقتاً')), `${T0}: the student's own pause stays`);
    await show(pg, { view: 'fly', mission: 'm0_walkaround' }); await until(pg, () => window.__flight.walk && window.__flight.walk.isOpen);
    await show(pg, { view: 'fly', start: 'final' }); const d1 = await seen();
    ok(!/الجولة لم تكتمل/.test(d1.toast) && !(await E(pg, () => document.querySelector('.fl-app').innerText.includes('الجولة لم تكتمل'))), `${T0}: nothing of the mission that was left is said over the new flight`);
    ok(!pg._errs.length, `${T0}: no error ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();
  }
  if (runs('lost')) {
    const no = await open(390, 844, true, { init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; } });
    await E(no, () => { window.__ck.show({ view: 'explore' }); }); await no.waitForTimeout(500);
    const box = (pg) => E(pg, () => { const e = document.querySelector('.fl-nogl'); return e && { text: e.textContent.trim().slice(0, 90), retry: !!e.querySelector('[data-retry]'), les: e.querySelector('a').getAttribute('href'), flat: /c172\/cockpit/.test(document.body.innerHTML), app: !!document.querySelector('.fl-app') }; });
    const m = await box(no);
    ok(m && m.retry && m.les === '/c172/lessons/' && !m.flat && !m.app && (await msgs(no, 'lost')).length === 1, `no WebGL: a plain message, «أعد المحاولة» and the lessons, no way to the old cockpit; the app hears lost ${JSON.stringify(m)}`);
    await shot(no, 'nogl');
    await press(no, '.fl-nogl [data-lessons]'); await no.waitForTimeout(150);
    ok((await msgs(no, 'go')).some((x) => x.to === '/c172/lessons/'), 'no WebGL: the lessons\' link is the app\'s to follow');
    ok(!no._errs.length, `no WebGL: no console or page error, no request to another host ${no._errs.slice(0, 3).join(' | ')}`);
    await no.context().close();

    const pg = await open(1180, 820, true); await show(pg, { view: 'fly', start: 'cruise' });
    await E(pg, () => { const g = window.__flight.renderer.getContext(); window.__lose = g.getExtension('WEBGL_lose_context'); window.__lose.loseContext(); });
    ok(await until(pg, () => !!document.querySelector('.fl-nogl'), null, 15000), 'WebGL lost in flight: the message shows');
    const w = await box(pg);
    ok(w && w.retry && !w.app && (await msgs(pg, 'lost')).length === 1, `WebGL lost: «أعد المحاولة» in its place, the app hears lost once ${JSON.stringify(w)}`);
    await press(pg, '.fl-nogl [data-retry]');
    ok(await until(pg, () => { const s = window.__ck.state(); return s.ready && s.view === 'fly' && s.start === 'cruise'; }, null, 60000), 'WebGL lost: «أعد المحاولة» opens the same flight again');
    ok(!pg._errs.filter((x) => !/context lost|CONTEXT_LOST/i.test(x)).length, `WebGL lost: no console or page error, no request to another host ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();
  }

  await b.close(); srv.close();
  console.log(`screenshots: ${SHOTS}`);
  console.log(fails.length ? `FLIGHT EMBED FAILED: ${fails.length}\n  ${fails.join('\n  ')}` : `FLIGHT EMBED OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
