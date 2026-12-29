// The live cockpit /c172/flight/ in Chromium (SwiftShader), with real clicks and taps (site/v2/flight/main.js, docs/flight-contract.md).
// At 360x800 and 390x844 (phones, touch), 844x390 (phone on its side, touch) and 1280x800 (desktop, mouse):
//   - the page alone (?solo=1): the start screen and its cards; entering the cockpit opens it held on the runway with the engine running
//     (docs/cockpit-unify-contract.md); everything below then runs on the ramp cold and dark, «استكشاف», with the drawer open
//   - EVERY operable element of data/cockpit-controls.json valid for the variant is activated through its hit button (a tap, or a
//     group target that opens the bottom sheet) and then through the sheet where it is a knob or a lever; sys.sw[state_key] must
//     change: keys count up, toggles flip, rotaries step, knobs and levers move, the yoke and the pedals move and spring back
//   - an element whose every other position springs back (the two halves of the manual trim switch: NOSE DN / NOSE UP -> OFF):
//     a tap opens its group's sheet (decision ق52), where its button is held and must spring back when let go
//   - a sheet's tiles (decision ق53: one big button per key or two-way switch, the breakers by bus) act like the element itself; an
//     ad hoc cluster ("near") opens the controls of at most NEAR_CAP elements, nearest the finger first, so a tap at an element's
//     centre and one on its control reach it (two taps); its zoom buttons (one for the panel, one per wheel's keys) frame the whole
//     cluster, so every element of it gets a button there, and each zoom is a real view (not one flat colour)
//   - the wheel's sheet: one zoom per wheel, where each key on it (PTT, CWS, A/P TRIM DISC, the trim halves) has its own button
//   - the manual electric trim held from the combined control (both halves at once, the trim wheel moves); every knob push from
//     its sheet's push button (sys.sw[key + ".push"] counts it); the map joystick's range, PAN and its pad (the map pointer moves)
//   - spring positions (START, TEST, RESET) by a long press on the hit button; a knob turned by a vertical drag; a head look by a
//     drag on empty space
//   - every hit button and every control of every sheet opened is at least 44x44 CSS px, and every hit button keeps a clear square
//     of 24 px that no neighbour's button covers (decision ق58)
//   - every view the bar offers (the presets of the data, the derived "yoke" view, the halves of a preset split on a narrow screen):
//     renderer.info.render.calls <= 100, a screenshot, and a tap at the projected centre of every visible element (elementFromPoint)
//     lands on a hit button that holds that element (its own, or a group/chooser that lists it), never a neighbour's
//   - no operable element needs the test-only __flight.focus: each has a hit button at a view of its own camera (or a view derived
//     from it), and the tests below reach it there; a chooser (a big ad hoc group) is gone through like a user would
//   - the keys on the wheel: PTT, A/P TRIM DISC and the hand microphone are held from their hit button, and PTT and A/P TRIM DISC
//     from the yokes' sheet as well
//   - 2017-2022: the standby instruments and their knob, the variant saved under "birjis-ck-var", the systems kept across the switch
//   - leaving the cockpit gives renderer.info.memory (geometries, textures, programs) back to its starting numbers
//   - every one of those activations is also judged by the systems' consequence (step B6, decision ق71): the page's systems are put
//     in the powered, engine-running state of Node (sim/systems.js "running", restored) before the tap, then the judge of
//     tools/flight/controls_expect.mjs (the same one tools/flight/controls_check.mjs uses) reads the snapshots before and after it
//     (and while held, for the pads and the spring positions): the right sw key, the right out / out.av field, the bus or breaker
//     consequence; the holds (PTT, A/P TRIM DISC, hand mic, START, TEST, RESET), the MET and every knob push are judged the same way
//   - no console error and no page error anywhere
// At 1280x800 also: the five modes (explore free; the four others locked for a visitor with no /api/cockpit/1 request, and running for
// a subscriber with the stub), the checklist ticking a step from a real tap, and the page without WebGL.
// Stubs: /api/auth/me, /api/cockpit/1 (placeholder words with the field names of content/c172/cockpit-modes.json; never its text),
// /api/progress. usage: node tests/flight_cockpit_test.js  (FLIGHT_SHOTS=<dir> keeps the screenshots there)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
// FLIGHT_SITE=<dir> serves another build (an older one, to see a check fail before its fix)
const ROOT = path.dirname(__dirname), SITE = process.env.FLIGHT_SITE ? path.resolve(process.env.FLIGHT_SITE) : path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const CONTROLS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/cockpit-controls.json'), 'utf8'));
const ROWS = CONTROLS.controls, byId = new Map(ROWS.map((c) => [c.id, c]));
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
// a subscriber of section 1 (no address anywhere: the header chip only shows the part of "email" before an @)
const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
const VISITOR = { user: null, config: {} };
// the subscriber texts, as placeholders: the field names of content/c172/cockpit-modes.json, public hotspot ids from the controls data
const HS = (id) => byId.get(id).hotspot;
const MODES_STUB = {
  checklist: ['master_bat', 'fuel_selector', 'parking_brake'].map((id, i) => ({ panels: ['nxi', 'classic'], hotspots: { nxi: HS(id), classic: HS(id) }, phase_ar: 'مرحلة تجريبية', step_ar: `خطوة تجريبية ${i + 1}`, step_en: `Placeholder step ${i + 1}` })),
  sim_intro_ar: 'نص تجريبي للمحاكاة', sim_realign_ar: 'نص تجريبي', fail_intro_ar: 'نص تجريبي للأعطال',
  failures: { alt_static: { effect_ar: 'أثر تجريبي' }, vac: { effect_ar: 'أثر تجريبي' }, backup: { effect_ar: 'أثر تجريبي' } }, facts_used: [],
  // the MFD checklists (step B6-A): placeholder lines for the public ids of data/checklists.json
  mfd_checklists: (() => { const st = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/checklists.json'), 'utf8')), m = { chk_poh_en: 'Placeholder notice', chk_poh_ar: 'تنبيه تجريبي', groups: {}, lists: {}, lines: {} };
    for (const g of st.groups) { m.groups[g.id] = { chk_grp_en: g.id, chk_grp_ar: 'مجموعة تجريبية' }; for (const l of g.lists) { m.lists[l.id] = { chk_list_en: l.id.replace(/_/g, ' '), chk_list_ar: `قائمة تجريبية ${l.id}` }; for (const it of l.items) m.lines[it.id] = { chk_line_en: it.id.replace(/_/g, ' '), chk_line_ar: 'بند تجريبي', chk_act_en: 'check', chk_act_ar: 'افحص' }; } }
    return m; })(),
};
const SIZES_ALL = [{ w: 360, h: 800, touch: true }, { w: 390, h: 844, touch: true }, { w: 844, h: 390, touch: true }, { w: 1280, h: 800, touch: false }];
// FLIGHT_SIZES=1280x800[,390x844] runs the per-size part at those sizes only (a quicker look while working; the full run uses all four)
const SIZES = process.env.FLIGHT_SIZES ? SIZES_ALL.filter((o) => process.env.FLIGHT_SIZES.split(',').includes(`${o.w}x${o.h}`)) : SIZES_ALL;
// FLIGHT_ONLY=boards runs only the block of the picture boards' UI issues (step L1c; a quick look while working), modes only the five modes
const ONLY = process.env.FLIGHT_ONLY || '';
const DESK = SIZES_ALL.find((o) => !o.touch);
const NEAR_CAP = 8;   // site/v2/flight/main.js: an ad hoc cluster's sheet lists at most this many elements (plus the keys on a wheel it holds)
const operable = (c) => c.type !== 'display';
// how an element is found and tapped (the bar's views, its hit button, the sheet's chooser and tiles): shared with the flight test
const { SOLO, go, cold, reveal, mode } = require('./lib/ck_page.cjs');
const { kindOf, springOnly, sw, st, closeAll, views, viewName, view, viewsOf, targets, findTarget, throughChooser, tap, tileOf, BUSY } = require('./lib/ck_drive.cjs');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// step B6-A: the displays powered up on the navigation map, and the Latin words drawn on the MFD canvas (a spy on fillText; the
// displays redrawn at once): { f, words(), K(), key }, key = the MFD softkey labelled CHKLIST
async function mfdChk(pg) {
  const f = (fn, a) => pg.evaluate(fn, a);
  await f(() => { const p = CanvasRenderingContext2D.prototype, ft = p.fillText; window.__mfdTxt = new Set();
    p.fillText = function (s, ...a) { if (this.canvas === window.__flight.displays.mfd) window.__mfdTxt.add(String(s)); return ft.call(this, s, ...a); };
    window.__flight.set('display_backup', 'OFF');   // no reversion (the failures mode may have left DISPLAY BACKUP in)
    for (const id of ['master_bat', 'master_alt', 'avn_bus1', 'avn_bus2']) window.__flight.set(id, 'ON'); });
  await pg.waitForFunction(() => { const a = window.__flight.sys.out.av; return a && a.mfd.phase !== 'boot' && a.mfd.phase !== 'off'; }, null, { timeout: 60000 });
  if ((await f(() => window.__flight.sys.out.av.mfd.phase)) === 'powerup') await f(() => window.__flight.press('mfd_ent'));
  await pg.waitForFunction(() => window.__flight.sys.out.av.mfd.page.id === 'nav_map', null, { timeout: 5000 });
  const words = async () => { await f(() => { window.__mfdTxt.clear(); window.__flight.displays.invalidate(); }); await pg.waitForFunction(() => window.__mfdTxt.size > 5, null, { timeout: 8000 }); await pg.waitForTimeout(100); return f(() => [...window.__mfdTxt]); };
  const key = await f(() => `mfd_softkey_${window.__flight.sys.out.av.mfd.softkeys.findIndex((k) => k.label === 'CHKLIST') + 1}`);
  return { f, words, key, K: () => f(() => window.__flight.sys.out.av.mfd.chklist), page: () => f(() => window.__flight.sys.out.av.mfd.page.id) };
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o)); const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const fails = [], oks = []; const ok = (c, m) => { (c ? oks : fails).push(m); if (process.env.FLIGHT_LIVE) console.error(c ? 'ok  ' : 'FAIL', m); };   // FLIGHT_LIVE=1: each line as it comes too
  // the judge of every control (step B6, decision ق71): the same module as the Node check, and the powered running state made in Node
  const { pathToFileURL } = require('url');
  const CE = await import(pathToFileURL(path.join(ROOT, 'tools/flight/controls_expect.mjs')).href);
  const CC = await import(pathToFileURL(path.join(ROOT, 'tools/flight/controls_check.mjs')).href);
  const { createSystems: mkSys } = await import(pathToFileURL(path.join(ROOT, 'sim/systems.js')).href);
  const JCTX = CC.loadCtx(), RUNNING = {};
  async function running(pg) {   // the systems of the page's variant, "running" (power on, engine at idle) at the page's parked env
    const { variant } = await st(pg);
    if (!RUNNING[variant]) {
      const env = await pg.evaluate(() => window.__flight.env);
      const s = mkSys(JCTX.P, { controls: JCTX.C, variant, seed: 1, start: 'running', env, avionics: JCTX.AV, world: JCTX.W });
      for (let i = 0; i < 30; i++) s.step(1 / 60, env);
      RUNNING[variant] = s.serialize();
    }
    await pg.evaluate((snap) => window.__flight.sys.restore(snap), RUNNING[variant]);
  }
  // the cold state of the page's variant (everything off, engine stopped), made in Node the same way
  const COLD = {};
  async function coldState(pg) {
    const { variant } = await st(pg);
    if (!COLD[variant]) {
      const env = await pg.evaluate(() => window.__flight.env);
      const s = mkSys(JCTX.P, { controls: JCTX.C, variant, seed: 1, start: 'cold', env, avionics: JCTX.AV, world: JCTX.W });
      for (let i = 0; i < 30; i++) s.step(1 / 60, env);
      COLD[variant] = s.serialize();
    }
    await pg.evaluate((snap) => window.__flight.sys.restore(snap), COLD[variant]);
  }
  const snapP = (pg) => pg.evaluate(`(${CE.SNAP_SRC})(window.__flight.sys, window.__flight.env)`);
  // sim time for the consequence to show (the engine, the flaps, the tanks), stepped in the page on top of its own loop. The view the
  // test runs in holds the aircraft (env.held: no fuel is burnt), these steps do not: the tank the selector takes from is judged by it
  // waits on the cockpit's own clock (view().t) and for a few frames: on a slow machine a frame holds less of it than the wall clock
  const simWait = (pg, ms) => pg.evaluate((s) => new Promise((r) => { const F = window.__flight, t0 = F.view().t, end = performance.now() + 60000; let n = 0; const f = () => ((++n > 6 && F.view().t - t0 >= s) || performance.now() > end ? r() : requestAnimationFrame(f)); f(); }), ms / 1000);
  const booted = (pg) => pg.waitForFunction(() => { const a = window.__flight.sys.out.av; return a && a.pfd.phase !== 'boot' && a.pfd.phase !== 'off' && a.mfd.phase !== 'boot' && a.mfd.phase !== 'off'; }, null, { timeout: 60000 });
  const settleSim = (pg, c) => pg.evaluate((n) => { const F = window.__flight; for (let i = 0; i < n; i++) F.sys.step(1 / 60, { ...F.env, held: false }); }, Math.round((CC.SETTLE[c.id] || 0.1) * 60));
  const judged = { n: 0, effect: 0, none: [] };
  // judges c from snapshot A (before) to B (after), through M (while held) when there is one; "" or what is wrong
  function verdict(c, A, M, B) {
    const rs = [];
    if (M) rs.push(CE.judge(c, A, M, JCTX));
    if (B) rs.push(CE.judge(c, M || A, B, JCTX));
    const bad = rs.filter((r) => !r.ok);
    judged.n++;
    if (rs.some((r) => r.effect)) judged.effect++; else judged.none.push(`${c.id}: ${rs.map((r) => r.how).join(' / ')}`);
    return bad.length ? `judge: ${bad.map((r) => r.how).join(' / ')}` : '';
  }
  // the same for a gesture made by the test itself (a hold, a push): restore the running state, A, act, M, release, B
  async function judgedGesture(pg, c, act, release) {
    await running(pg);
    const A = await snapP(pg);
    await act();
    await settleSim(pg, c);
    const M = await snapP(pg);
    if (release) { await release(); await settleSim(pg, c); }
    return verdict(c, A, M, release ? await snapP(pg) : null);
  }

  // a page with the stubs; pg._errs collects console errors and page errors, pg._ck counts /api/cockpit/1 requests
  async function open(o) {
    const ctx = await b.newContext({ viewport: { width: o.w, height: o.h }, isMobile: o.touch, hasTouch: o.touch, deviceScaleFactor: 1, reducedMotion: o.motion ? 'no-preference' : 'reduce' });
    const pg = await ctx.newPage();
    pg._errs = [];
    pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    pg._ck = 0;
    pg._ckDown = !!o.ckDown;   // the content function does not answer (503) while this is true
    await pg.route('**/api/cockpit/1', (r) => { pg._ck++; if (pg._ckDown) return r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"down"}' }); return r.fulfill({ status: o.paid ? 200 : 401, contentType: 'application/json', body: JSON.stringify(o.paid ? { modes: o.modes || MODES_STUB, facts: {} } : { error: 'signin', section: 1 }) }); });
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o.paid ? PAID_ME : VISITOR) }));
    await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
    if (o.nogl) await pg.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await pg.goto(U + SOLO);
    await pg.waitForFunction('window.__flight && document.querySelector("[data-enter]")', null, { timeout: 30000 });
    if (o.paid) await pg.waitForFunction('window.__flight.paid', null, { timeout: 10000 });
    else await pg.waitForTimeout(300);
    return pg;
  }
  // «القمرة» on the start screen, then the ramp cold and dark with the drawer (the views, the modes, the panel's year) in sight
  async function enter(pg) {
    await pg.click('[data-enter]'); await pg.waitForFunction('window.__flight.ready', null, { timeout: 60000 });
    await cold(pg); await reveal(pg, '.fl-presets'); await pg.waitForTimeout(200);
  }
  const preset = (pg, name) => view(pg, { preset: name, part: 0 });
  // the controls of the open sheet smaller than 44x44
  const smallInSheet = (pg) => pg.evaluate(() => [...document.querySelectorAll('.fl-sheet button, .fl-sheet input, .fl-sheet [tabindex]')]
    .filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return { c: e.className, w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.w < 44 || x.h < 44));
  // a real click on a control inside the sheet section of `id`
  async function sheetClick(pg, id, sel, idx = 0) {
    const loc = pg.locator(`.fl-sheet .fl-sec[data-id="${id}"] ${sel}`).nth(idx);
    await loc.scrollIntoViewIfNeeded();
    await loc.click();
    await pg.waitForTimeout(60);
  }

  // an element whose only steady position is its rest position (every other one springs back): acting on it = holding a spring
  // position, on its own hit button (at) or on its sheet's button; it must read that position while held and spring back
  async function holdSpring(pg, c, at) {
    const key = c.state_key, spring = Object.keys(c.momentary_to)[0], back = c.momentary_to[spring];
    if (at) await pg.mouse.move(at.x, at.y);
    else {
      const loc = pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"] .fl-pos .fl-big`, { hasText: spring }).first();
      if (!(await loc.count())) return `sheet: no ${spring} button`;
      await loc.scrollIntoViewIfNeeded(); const r = await loc.boundingBox();
      await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    }
    await pg.mouse.down(); await pg.waitForTimeout(at ? 800 : 400);
    const held = await sw(pg, key);
    if (pg._judge) { await settleSim(pg, c); pg._M = await snapP(pg); }
    await pg.mouse.up(); await pg.waitForTimeout(120);
    const rel = await sw(pg, key);
    return held === spring && rel === back ? '' : `held ${spring}: ${key} ${held} while held, ${rel} when let go (want ${spring} then ${back})`;
  }
  // the keys mounted on a wheel (layout.js mountOf): a sheet that holds the wheel holds them too, beyond an ad hoc cluster's cap
  const mountedOf = (pg) => pg.evaluate((rows) => rows.filter((c) => { try { const L = window.__flight.cockpit.layout; return L.inVariant(c) && !!L.mountOf(c); } catch { return false; } }).map((c) => c.id), ROWS);
  // an ad hoc cluster's sheet: at most NEAR_CAP elements besides a wheel's keys; "" or what is wrong
  async function nearCapped(pg) {
    const s = await st(pg), m = new Set(await mountedOf(pg)), n = (s.sheet || []).filter((id) => !m.has(id)).length;
    return n <= NEAR_CAP ? '' : `an ad hoc cluster's sheet lists ${n} elements (cap ${NEAR_CAP}): ${JSON.stringify(s.sheet)}`;
  }
  const zoomedTo = [];   // elements reached through a sheet's zoom (their centre covered at every view of their camera)
  // how varied the 3D view is (the canvas drawn and read in one task, 32x32): a camera inside a wheel or a panel gives one flat
  // colour (the review of B5: a zoom on a wheel and the panel behind it at 360x800 gave 5 colours); a real view gives 25 or more
  const variety = (pg) => pg.evaluate(() => {
    window.__flight.render();
    const t = document.createElement('canvas'); t.width = 32; t.height = 32;
    const g = t.getContext('2d'); g.drawImage(document.querySelector('.fl-canvas'), 0, 0, 32, 32);
    const d = g.getImageData(0, 0, 32, 32).data, set = new Set();
    for (let i = 0; i < d.length; i += 4) set.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`);
    return set.size;
  });
  const MIN_COLOURS = 12;
  // the zoom buttons of the open sheet: [{ i, ids, label }] (one per frame: the panel's, each wheel's keys, decision ق56)
  const zoomsIn = (pg) => pg.evaluate(() => [...document.querySelectorAll('.fl-sheet [data-zoom]')].map((e) => ({ i: +e.dataset.zoom, ids: (e.dataset.zoomIds || '').split(' ').filter(Boolean), label: e.textContent.trim() })));
  const settle = async (pg) => { await pg.waitForFunction(() => !window.__flight.rig.moving, null, { timeout: BUSY }); await pg.waitForTimeout(150); };
  // activates element c through the cockpit (hit button, then the sheet where it has one); returns a failure text or "".
  // With pg._judge, the page is first put in the running state and the systems' consequence is judged too (decision ق71)
  // what the Node check sets up before an element's press (tools/flight/controls_check.mjs, its scenario), done here on the
  // restored running state so the tap has something to change: MIC on COM2 before the COM1 MIC key (review B6-B R12; an order
  // of the list cannot do it, running() restores MIC COM1 before every tap)
  const BEFORE = { aud_com1: ['aud_com2'] };
  async function activate(pg, o, c, smalls) {
    pg._A = null; pg._M = null;
    if (pg._judge) await running(pg);
    if (pg._judge && BEFORE[c.id]) {
      await pg.evaluate((ids) => { for (const id of ids) { window.__flight.sys.press(id); window.__flight.sys.release(id); } }, BEFORE[c.id]);
      await pg.waitForTimeout(100);
    }
    const why = await activateRaw(pg, o, c, smalls);
    if (why || !pg._judge || !pg._A) return why;
    await settleSim(pg, c);
    return verdict(c, pg._A, pg._M, await snapP(pg));
  }
  async function activateRaw(pg, o, c, smalls) {
    await closeAll(pg);
    const key = c.state_key, kind = kindOf(c);
    let t = await findTarget(pg, c);
    if (!t) return 'no hit button at the views of its camera';
    const before = await sw(pg, key);
    if (pg._judge) pg._A = await snapP(pg);
    await tap(pg, o, t);
    if (t.kind !== 'one') await throughChooser(pg, c);
    let s = await st(pg);
    if (t.group === 'near') { const cap = await nearCapped(pg); if (cap) return cap; }
    if (t.kind !== 'one' && !(s.sheet || []).includes(c.id) && (await pg.locator('.fl-sheet [data-zoom]').count())) {
      // its centre is covered here, so it is not among the nearest: the sheet's zoom that frames it (ق53, ق56), then a tap on it
      const zl = pg.locator(`.fl-sheet [data-zoom-ids~="${c.id}"]`);
      await ((await zl.count()) ? zl : pg.locator('.fl-sheet [data-zoom]')).first().click();
      await pg.waitForFunction(() => !window.__flight.rig.moving, null, { timeout: BUSY }); await pg.waitForTimeout(100);
      const t2 = (await targets(pg, c.id)).sort((a, b) => (b.kind === 'one') - (a.kind === 'one') || b.own - a.own)[0];
      if (!t2) return `not in the sheet of ${JSON.stringify(t.ids)}, and no button after its zoom`;
      t = t2; zoomedTo.push(c.id);
      await tap(pg, o, t);
      if (t.kind !== 'one') await throughChooser(pg, c);
      s = await st(pg);
    }
    const tile = await tileOf(pg, c);
    let sheetOpen = !!(s.sheet && s.sheet.includes(c.id)) && ((await pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"]`).count()) > 0 || !!tile);
    // a MET half: a tap opens its group's sheet with the combined control first; the half itself is held there
    if (springOnly(c)) {
      if (!sheetOpen) return `a tap on a spring-only element did not open a sheet with it (${t.kind}, ${JSON.stringify(s.sheet)})`;
      if (!(await pg.locator('.fl-sheet .fl-met').count())) return 'its sheet has no combined MET control';
      return holdSpring(pg, c);
    }
    if (t.kind === 'one') {
      if (kind === 'positions' || kind === 'press') {
        const after = await sw(pg, key);
        if (c.value !== undefined) return after === c.value ? '' : `tap: ${key} ${before} -> ${after}, want ${c.value}`;
        if (kind === 'press') return after === before + 1 ? '' : `tap: key count ${before} -> ${after}`;
        return after !== before && c.positions.includes(after) ? '' : `tap: ${key} ${before} -> ${after}`;
      }
      if (!sheetOpen) return `tap on a ${kind} did not open its sheet (${JSON.stringify(s.sheet)})`;
    } else if (!sheetOpen) return `group target ${JSON.stringify(t.ids)} did not open a sheet with it (${JSON.stringify(s.sheet)})`;
    // in the sheet
    smalls.push(...(await smallInSheet(pg)).map((x) => `${c.id}: ${x.c} ${x.w}x${x.h}`));
    if (tile) {   // a tile: a tap presses the key, or flips the switch to its other position
      await tile.scrollIntoViewIfNeeded(); await tile.click(); await pg.waitForTimeout(60);
      const after = await sw(pg, key);
      if (c.value !== undefined) return after === c.value ? '' : `tile: ${key} ${before} -> ${after}, want ${c.value}`;
      if (kind === 'press') return after === before + 1 ? '' : `tile: key count ${before} -> ${after}`;
      return after !== before && c.positions.includes(after) ? '' : `tile: ${key} ${before} -> ${after}`;
    }
    if (kind === 'positions') {
      const idx = await pg.evaluate((id) => [...document.querySelectorAll(`.fl-sheet .fl-sec[data-id="${id}"] .fl-pos .fl-big`)].findIndex((b) => b.getAttribute('aria-pressed') === 'false' && !b.querySelector('small')), c.id);
      if (idx < 0) return springOnly(c) ? holdSpring(pg, c) : 'sheet: no other position button';
      await sheetClick(pg, c.id, '.fl-pos .fl-big', idx);
    } else if (kind === 'press') {
      await sheetClick(pg, c.id, '.fl-press');
    } else if (kind === 'slider') {
      await sheetClick(pg, c.id, '.fl-step', Number(before) >= c.positions.max ? 0 : 1);   // in the DOM: −, the slider, +
      if (!(await pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"] input.fl-range`).count())) return 'sheet: no slider';
    } else if (kind === 'encoder') {
      await sheetClick(pg, c.id, '.fl-step', 1);
      const after = await sw(pg, key);
      return after === before + 1 ? '' : `sheet +: clicks ${before} -> ${after}`;
    } else if (kind === 'detents') {
      const idx = c.positions.findIndex((p) => p !== before && Number(p) !== Number(before));
      await sheetClick(pg, c.id, '.fl-pos .fl-big', idx);
      const after = await sw(pg, key);
      return Number(after) === c.positions[idx] ? '' : `sheet detent: ${before} -> ${after}`;
    } else if (kind === 'pad') {
      const pad = pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"] .fl-pad`);
      await pad.scrollIntoViewIfNeeded();
      const r = await pad.boundingBox();
      await pg.mouse.move(r.x + r.width * 0.85, r.y + r.height * 0.2);
      await pg.mouse.down(); await pg.waitForTimeout(80);
      const held = await sw(pg, key);
      if (pg._judge) pg._M = await snapP(pg);
      await pg.mouse.up(); await pg.waitForTimeout(80);
      const back = await sw(pg, key);
      if (!(Array.isArray(held) && held.some((x) => Math.abs(x) > 0.3))) return `pad held: ${JSON.stringify(held)}`;
      if (!back.every((x) => x === 0)) return `pad did not spring back: ${JSON.stringify(back)}`;
      if (c.positions.axes.includes('brake_left')) {   // the brake buttons are held
        const bl = pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"] .fl-pos .fl-big`).first();
        await bl.scrollIntoViewIfNeeded();
        const br = await bl.boundingBox();
        await pg.mouse.move(br.x + br.width / 2, br.y + br.height / 2); await pg.mouse.down(); await pg.waitForTimeout(80);
        const brk = await sw(pg, key); await pg.mouse.up(); await pg.waitForTimeout(80);
        const brk2 = await sw(pg, key);
        if (!(brk[1] === 1 && brk2[1] === 0)) return `left brake hold: ${JSON.stringify(brk)} then ${JSON.stringify(brk2)}`;
      }
      return '';
    }
    const after = await sw(pg, key);
    if (c.value !== undefined) return after === c.value ? '' : `sheet: ${before} -> ${after}, want ${c.value}`;
    if (kind === 'press') return after === before + 1 ? '' : `sheet press: ${before} -> ${after}`;
    return !same(after, before) ? '' : `sheet: ${key} stayed ${JSON.stringify(before)}`;
  }

  for (const o of ONLY ? [] : SIZES) {
    const tag = `${o.w}x${o.h}`;
    const pg = await open({ ...o, paid: false });
    // ---- start screen
    const startUi = await pg.evaluate(() => ({ cards: [...document.querySelectorAll('.fl-start .card h3')].map((h) => h.textContent), soon: document.querySelectorAll('.fl-soon[aria-disabled="true"]').length,
      links: [...document.querySelectorAll('.fl-start a')].map((a) => a.getAttribute('href')), notice: (document.getElementById('flNotice') || {}).textContent || '' }));
    ok(same(startUi.cards, ['القمرة', 'المهمات', 'رحلة كاملة', 'تشغيل من الصفر', 'دفتر الطيار', 'طيران حر']) && startUi.soon === 0, `${tag} start: the cockpit, the missions, the full flight, the cold start, the logbook and free flight (ق171), no «قريباً» card (ق138) ${JSON.stringify(startUi.cards)}`);
    ok(startUi.links.includes('/c172/') && !startUi.links.some((x) => /c172\/cockpit/.test(x)) && /ليست بيانات تشغيل/.test(startUi.notice), `${tag} start: links /c172/, none to the flat cockpit, and the notice`);
    await pg.click('[data-enter]');
    await pg.waitForFunction('window.__flight.ready', null, { timeout: 60000 });
    await pg.waitForTimeout(300);
    const f0 = await pg.evaluate(() => ({ ck: window.__ck.state(), drawer: window.__flight.drawer(), park: window.__flight.sys.sw['ctl.park'], rpm: Math.round(window.__flight.sys.out.eng.rpm) }));
    ok(f0.ck.view === 'explore' && f0.ck.start === 'lineup' && f0.ck.held && f0.park === 'SET' && f0.rpm > 500 && !f0.drawer, `${tag} the first opening: the runway's start held in «${f0.ck.view}», the engine at ${f0.rpm} RPM, the parking brake ${f0.park}, the drawer ${f0.drawer ? 'open' : 'closed'}`);
    await cold(pg); await reveal(pg, '.fl-presets', o.touch ? (s) => pg.tap(s) : null); await pg.waitForTimeout(300);
    const s0 = await st(pg), coldSys = await pg.evaluate(() => window.__flight.sys.serialize());   // the cold cockpit, for the B5 checks
    ok(s0.screen === 'cockpit' && s0.variant === '2023+' && s0.preset === 'eye' && s0.mode.mode === 'explore', `${tag} cockpit: open, 2023+ by default, eye preset, explore`);
    const dirs = await pg.evaluate(() => ({ app: document.querySelector('.fl-app').getAttribute('dir'), stage: document.querySelector('.fl-stage').getAttribute('dir'), hits: document.querySelector('.fl-hitlayer').getAttribute('dir'),
      canvas: getComputedStyle(document.querySelector('.fl-canvas')).direction, scrollX: document.documentElement.scrollWidth > innerWidth, inert: document.querySelector('main').inert && document.querySelector('header.top').inert }));
    ok(dirs.app === 'rtl' && dirs.stage === 'ltr' && dirs.hits === 'ltr' && dirs.canvas === 'ltr' && !dirs.scrollX && dirs.inert, `${tag} cockpit: the UI is RTL, the scene and the hit layer LTR, no sideways scroll, the page behind inert ${JSON.stringify(dirs)}`);

    // ---- every view of the bar: hit sizes, draw calls, a screenshot, and a tap at the centre of every visible element
    const VIEWS = await views(pg), reachAt = {};
    for (const v of VIEWS) {
      const p = viewName(v);
      await closeAll(pg);
      await view(pg, v);
      const calls = (await pg.evaluate('window.__flight.render()')).calls;
      const small = await pg.evaluate(() => window.__flight.hits().filter((h) => h.width < 43.5 || h.height < 43.5).map((h) => `${h.ids.join(',')} ${Math.round(h.width)}x${Math.round(h.height)}`));
      const n = await pg.evaluate(() => window.__flight.hits().length);
      ok(calls > 0 && calls <= 100, `${tag} view ${p}: ${calls} draw calls (<= 100)`);
      ok(n > 0 && !small.length, `${tag} view ${p}: ${n} hit buttons, all at least 44x44 ${small.slice(0, 5).join(' ')}`);
      // and none is a sliver under its neighbours (ق58): the part of each button that is itself at elementFromPoint holds a square of
      // CLEAR_MIN (24 px, sampled on a 2 px grid: 22 px or more). The review of B5 found SOFTKEY 12 wholly covered at 360x800
      const sliver = await pg.evaluate(() => {
        window.__flight.hits();
        const bad = [];
        for (const el of document.querySelectorAll('.fl-hit')) {
          const b = el.getBoundingClientRect(), S = 2, nx = Math.floor(b.width / S), ny = Math.floor(b.height / S), dp = new Array(nx * ny).fill(0);
          let best = 0;
          for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
            const x = b.left + (i + 0.5) * S, y = b.top + (j + 0.5) * S;
            if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight || document.elementFromPoint(x, y) !== el) continue;
            const k = j * nx + i; dp[k] = 1 + Math.min(i ? dp[k - 1] : 0, j ? dp[k - nx] : 0, i && j ? dp[k - nx - 1] : 0); best = Math.max(best, dp[k]);
          }
          if (best * S < 22) bad.push(`${el.dataset.ids.split(' ').slice(0, 3).join(',')} ${best * S}px`);
        }
        return bad;
      });
      ok(!sliver.length, `${tag} view ${p}: every hit button keeps a clear square of 24 px of its own, none is a sliver under a neighbour ${sliver.slice(0, 5).join('; ')}`);
      const efp = await pg.evaluate(() => {
        window.__flight.hits();
        const L = document.querySelector('.fl-hitlayer').getBoundingClientRect(), bad = [];
        let n = 0;
        for (const r of window.__flight.rects()) {
          if (!r.visible) continue;
          const x = L.left + r.x + r.w / 2, y = L.top + r.y + r.h / 2;
          if (x < L.left + 1 || y < L.top + 1 || x > L.right - 1 || y > L.bottom - 1) continue;   // its centre is off screen
          n++;
          const el = document.elementFromPoint(x, y), hb = el && el.closest('.fl-hit');
          if (!hb || !hb.dataset.ids.split(' ').includes(r.id)) bad.push(`${r.id} -> ${hb ? hb.dataset.ids.split(' ').slice(0, 3).join(',') : el ? (el.className || el.tagName) : 'nothing'}`);
        }
        return { n, bad };
      });
      ok(efp.n > 0 && !efp.bad.length, `${tag} view ${p}: a tap at the centre of each of its ${efp.n} visible elements lands on a button that holds it ${efp.bad.slice(0, 6).join('; ')}`);
      reachAt[p] = await pg.evaluate(() => window.__flight.hits().flatMap((h) => h.ids));
      await pg.waitForTimeout(150);
      await pg.screenshot({ path: path.join(SHOTS, `${tag}-${p}.png`) });
      const pressed = await pg.evaluate(() => [...document.querySelectorAll('.fl-presets [aria-pressed="true"]')].map((b) => `${b.dataset.preset}/${b.dataset.part}`));
      ok(same(pressed, [`${v.preset}/${v.part}`]), `${tag} view ${p}: its button is the pressed one ${JSON.stringify(pressed)}`);
    }
    {   // no operable element needs __flight.focus: each has a hit button at a view of its own camera, or at one derived from it
      const need = ROWS.filter((c) => operable(c) && (!c.variant || c.variant === '2023+'))
        .filter((c) => !VIEWS.filter((v) => v.preset === c.camera || v.of === c.camera).some((v) => (reachAt[viewName(v)] || []).includes(c.id))).map((c) => `${c.id}@${c.camera}`);
      ok(!need.length, `${tag} 2023+: no operable element needs __flight.focus (${need.length}: ${need.join(' ')}); views ${VIEWS.map((v) => `${viewName(v)} «${v.label}»`).join(', ')}`);
    }

    // ---- every operable element of 2023+, through the cockpit
    const vr = (v) => ROWS.filter((c) => operable(c) && (!c.variant || c.variant === v));
    const smalls = [], bad = [];
    let done = 0;
    pg._judge = true; judged.n = 0; judged.effect = 0; judged.none = [];
    for (const c of vr('2023+')) {
      let why = '';
      try { why = await activate(pg, o, c, smalls); } catch (e) { why = 'error: ' + String(e.message || e).split('\n')[0]; }
      if (why) bad.push(`${c.id} (${why})`); else done++;
    }
    pg._judge = false;
    await closeAll(pg);
    ok(!bad.length, `${tag} 2023+: ${done} of ${vr('2023+').length} operable elements acted on through their hit button or sheet, each judged from the running state by its function (${judged.n} judged, ${judged.effect} with a consequence the crew sees) ${bad.slice(0, 8).join('; ')}`);
    console.log(`note ${tag}: taps whose element does nothing in the running state (as the real unit): ${judged.none.join(' | ') || 'none'}`);
    ok(!judged.none.some((x) => /^aud_com1:/.test(x)), `${tag} 2023+: the COM1 MIC key, tapped with MIC on COM2, moves MIC to COM1 (${judged.none.filter((x) => /^aud_com1:/.test(x)).join('') || 'it did'})`);
    console.log(`note ${tag}: reached after a sheet's zoom: ${zoomedTo.length ? zoomedTo.splice(0).join(', ') : 'none'}`);
    ok(!smalls.length, `${tag} 2023+: every control of every sheet opened is at least 44x44 ${smalls.slice(0, 6).join('; ')}`);

    // A gesture on a hit button (a long press, a drag, a hold) needs the element's own button. Where the element shares a group
    // button at every view of its camera at this size (its neighbours are too close to it there), the user makes the same
    // gesture on its row of the sheet that the group button opens (the picker that lists it): checked that way, and counted.
    const viaSheet = [];
    async function openSheetOf(pg, c) {
      await closeAll(pg);
      const t = await findTarget(pg, c);
      if (!t) return false;
      await tap(pg, o, t);
      if (t.kind !== 'one') await throughChooser(pg, c);
      return (await pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"], .fl-sheet .fl-tile[data-id="${c.id}"]`).count()) > 0;
    }
    async function pressOn(pg, loc, ms) {
      await loc.scrollIntoViewIfNeeded(); const r = await loc.boundingBox();
      await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await pg.mouse.down(); await pg.waitForTimeout(ms);
    }
    // ---- spring positions by a long press on the hit button (the switch springs back when let go)
    for (const id of ['stby_batt', 'elt', 'ignition']) {
      const c = byId.get(id), spring = Object.keys(c.momentary_to)[0], back = c.momentary_to[spring];
      await closeAll(pg);
      const t = await findTarget(pg, c, { one: true });
      if (!t) {
        const open = await openSheetOf(pg, c), loc = pg.locator(`.fl-sheet .fl-sec[data-id="${id}"] .fl-pos .fl-big`, { hasText: spring });
        if (!open || !(await loc.count())) { ok(false, `${tag} long press ${id}: no single hit button, and no ${spring} button in a sheet`); continue; }
        let held, rel;
        const jw = await judgedGesture(pg, c, async () => { await pressOn(pg, loc.first(), 400); held = await sw(pg, c.state_key); },
          async () => { await pg.mouse.up(); await pg.waitForTimeout(120); rel = await sw(pg, c.state_key); });
        viaSheet.push(`long press ${id}`);
        ok(held === spring && rel === back && !jw, `${tag} long press ${id} (it shares a group button at this size: on its sheet's ${spring} button): ${held} while held, ${rel} when let go (want ${spring} then ${back}) ${jw}`);
        continue;
      }
      let held, rel;
      const jw = await judgedGesture(pg, c, async () => { await pg.mouse.move(t.x, t.y); await pg.mouse.down(); await pg.waitForTimeout(800); held = await sw(pg, c.state_key); },
        async () => { await pg.mouse.up(); await pg.waitForTimeout(120); rel = await sw(pg, c.state_key); });
      const card = (await st(pg)).card;
      ok(held === spring && rel === back && card === id && !jw, `${tag} long press ${id}: ${held} while held, ${rel} when let go (want ${spring} then ${back}), card shown; judged from the running state ${jw}`);
    }
    // ---- the trim wheel turned by a drag: its near side goes with the finger, and forward (up on the screen) is nose down (IM 7-24;
    // cockpit-real: until then every knob's drag up meant more, so the wheel turned against the hand)
    {
      await closeAll(pg);
      const c = byId.get('trim'), t = await findTarget(pg, c, { one: true }), before = await sw(pg, 'ctl.trim');
      if (t) {
        await pg.mouse.move(t.x, t.y); await pg.mouse.down(); for (let i = 1; i <= 6; i++) { await pg.mouse.move(t.x, t.y - i * 10); await pg.waitForTimeout(16); } await pg.mouse.up(); await pg.waitForTimeout(100);
        const after = await sw(pg, 'ctl.trim'), s = await st(pg);
        ok(after < before && !s.sheet, `${tag} trim wheel: a drag up turns it forward, nose down (${before} -> ${after}), and opens no sheet`);
      } else {
        const open = await openSheetOf(pg, c), b0 = await sw(pg, 'ctl.trim');
        if (open) await sheetClick(pg, 'trim', '.fl-step', 1);
        const after = await sw(pg, 'ctl.trim');
        viaSheet.push('trim drag');
        ok(open && after > b0, `${tag} trim wheel (it shares a group button at this size: its sheet's + step) ${b0} -> ${after}`);
      }
    }
    // ---- head look: a drag on empty space
    {
      await closeAll(pg);
      await preset(pg, 'eye');
      const pt = await pg.evaluate(() => { const r = document.querySelector('.fl-stage').getBoundingClientRect(); for (let fy = 0.15; fy < 0.9; fy += 0.05) for (let fx = 0.3; fx < 0.8; fx += 0.05) { const x = r.left + r.width * fx, y = r.top + r.height * fy; if (document.elementFromPoint(x, y)?.classList.contains('fl-canvas')) return { x, y }; } return null; });
      const l0 = await pg.evaluate('window.__flight.rig.pose().look');
      if (pt) { await pg.mouse.move(pt.x, pt.y); await pg.mouse.down(); for (let i = 1; i <= 5; i++) { await pg.mouse.move(pt.x + i * 12, pt.y + i * 4); await pg.waitForTimeout(16); } await pg.mouse.up(); }
      const l1 = await pg.evaluate('window.__flight.rig.pose().look'), s = await st(pg);
      ok(pt && !same(l0, l1) && !s.card && !s.sheet, `${tag} head look: a drag on empty space turns the head ${JSON.stringify(l0)} -> ${JSON.stringify(l1)} and activates nothing`);
    }

    // ---- the keys on the wheel and the hand microphone: held from their own hit button (the yoke view, a near view of the wheels)
    for (const id of ['ptt', 'ap_disc', 'hand_mic']) {
      await closeAll(pg);
      const c = byId.get(id), t = await findTarget(pg, c, { one: true });
      if (!t) {
        const open = await openSheetOf(pg, c), loc = pg.locator(`.fl-sheet .fl-sec[data-id="${id}"] .fl-press, .fl-sheet .fl-tile[data-id="${id}"]`);
        if (!open || !(await loc.count())) { ok(false, `${tag} hold ${id}: no single hit button, and no hold button in a sheet`); continue; }
        let held, rel;
        const jw = await judgedGesture(pg, c, async () => { await pressOn(pg, loc.first(), 300); held = await pg.evaluate((k) => window.__flight.sys.held(k), c.state_key); },
          async () => { await pg.mouse.up(); await pg.waitForTimeout(120); rel = await pg.evaluate((k) => window.__flight.sys.held(k), c.state_key); });
        viaSheet.push(`hold ${id}`);
        ok(held && !rel && !jw, `${tag} hold ${id} (it shares a group button at this size: its sheet's hold button): held while pressed (${held}), let go after (${!rel}), judged from the running state ${jw}`);
        continue;
      }
      let held, rel;
      const jw = await judgedGesture(pg, c, async () => { await pg.mouse.move(t.x, t.y); await pg.mouse.down(); await pg.waitForTimeout(300); held = await pg.evaluate((k) => window.__flight.sys.held(k), c.state_key); },
        async () => { await pg.mouse.up(); await pg.waitForTimeout(120); rel = await pg.evaluate((k) => window.__flight.sys.held(k), c.state_key); });
      ok(held && !rel && !jw, `${tag} hold ${id} from its hit button at view ${viewName(t.view)}: held while pressed (${held}), let go after (${!rel}), judged from the running state ${jw}`);
    }
    console.log(`note ${tag}: gestures made on a sheet because the element shares a group button at every view of its camera here: ${viaSheet.length ? viaSheet.join(', ') : 'none'}`);
    // ---- and from the yokes' sheet: PTT and A/P TRIM DISC have their own hold buttons there
    {
      await closeAll(pg);
      const y = byId.get('yoke'), t = await findTarget(pg, y);
      if (t) { await tap(pg, o, t); if (t.kind !== 'one') await throughChooser(pg, y); }
      const s = await st(pg), res = [];
      for (const id of ['ap_disc', 'ptt']) {
        const loc = pg.locator(`.fl-sheet .fl-sec[data-id="${id}"] .fl-press, .fl-sheet .fl-tile[data-id="${id}"]`);
        if (!(await loc.count())) { res.push(`${id}: not in the sheet`); continue; }
        await loc.scrollIntoViewIfNeeded(); const r = await loc.boundingBox();
        await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await pg.mouse.down(); await pg.waitForTimeout(200);
        const held = await pg.evaluate((k) => window.__flight.sys.held(k), byId.get(id).state_key);
        await pg.mouse.up(); await pg.waitForTimeout(100);
        const rel = await pg.evaluate((k) => window.__flight.sys.held(k), byId.get(id).state_key);
        if (!held || rel) res.push(`${id}: held ${held}, after ${rel}`);
      }
      ok(t && s.sheet && s.sheet.includes('yoke') && !res.length, `${tag} the yokes' sheet holds A/P TRIM DISC and PTT, each held while pressed ${JSON.stringify(s.sheet)} ${res.join('; ')}`);
      await closeAll(pg);
    }

    // ---- step B5: dense clusters, the combined MET control, the map joystick and every knob push, all from real taps
    const smallsB5 = [];
    // the cold cockpit again (the loop above left every breaker pulled and every switch moved), then BAT, ALT and both AVN buses on
    const powerUp = () => pg.evaluate((snap) => { const F = window.__flight; F.sys.restore(snap); for (const id of ['master_bat', 'master_alt', 'avn_bus1', 'avn_bus2']) F.set(id, 'ON'); for (let i = 0; i < 120 * 60; i++) F.sys.step(1 / 120); }, coldSys);
    const powerDown = () => pg.evaluate(() => { const F = window.__flight; for (const id of ['avn_bus2', 'avn_bus1', 'master_alt', 'master_bat']) F.set(id, 'OFF'); });
    const tapLoc = async (loc) => { await loc.scrollIntoViewIfNeeded(); const r = await loc.boundingBox(); await tap(pg, o, { x: r.x + r.width / 2, y: r.y + r.height / 2 }); };
    {   // the breakers: a group button holding four or more of them opens tiles under their bus rows (ق53); a tile pulls and pushes one
      await closeAll(pg);
      await pg.evaluate((snap) => window.__flight.sys.restore(snap), coldSys);
      let tb = null;   // the button that holds the most of them (from the seat the wheel's keys and the switches beside them have lists of their own)
      for (const v of (await views(pg)).filter((v) => v.preset === 'breakers' || v.preset === 'eye')) {
        await view(pg, v);
        tb = await pg.evaluate(() => { window.__flight.hits(); let best = null; for (const e of document.querySelectorAll('.fl-hit')) { const ids = e.dataset.ids.split(' '), cb = ids.filter((i) => i.startsWith('cb_')).length; if (e.dataset.kind === 'one' || cb < 4 || (best && best.cb >= cb)) continue; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (document.elementFromPoint(x, y) === e) best = { x, y, n: ids.length, cb }; }
          if (best && best.n > 30) {   // a cluster bigger than the breakers themselves (360 px wide): tapped on the breaker in their middle, as a student does; the sheet lists what is nearest the finger
            const L = document.querySelector('.fl-hitlayer').getBoundingClientRect(), on = window.__flight.rects().filter((r) => r.visible && r.id.startsWith('cb_')).map((r) => ({ x: L.left + r.x + r.w / 2, y: L.top + r.y + r.h / 2 }))
              .filter((p) => { const e = document.elementFromPoint(p.x, p.y); return e && e.closest('.fl-hit') && e.closest('.fl-hit').dataset.ids.split(' ').length === best.n; });
            if (on.length) { const m = on.reduce((a, p) => ({ x: a.x + p.x / on.length, y: a.y + p.y / on.length }), { x: 0, y: 0 }), d = (p) => Math.hypot(p.x - m.x, p.y - m.y); Object.assign(best, on.sort((a, b) => d(a) - d(b))[0]); }
          }
          return best; });
        if (tb) break;
      }
      if (tb) {
        await tap(pg, o, tb);
        const s = await pg.evaluate(() => ({ sheet: window.__flight.state().sheet || [], tiles: [...document.querySelectorAll('.fl-sheet .fl-tile')].map((e) => e.dataset.id), heads: [...document.querySelectorAll('.fl-tiles-sec h3')].map((h) => h.textContent), secs: document.querySelectorAll('.fl-sheet .fl-sec[data-id^="cb_"]').length }));
        const cbs = s.sheet.filter((i) => i.startsWith('cb_')), id = cbs[0], k = id && byId.get(id).state_key;
        const tl = pg.locator(`.fl-sheet .fl-tile[data-id="${id}"]`), before = await sw(pg, k);
        await tapLoc(tl); const mid = await sw(pg, k), mark = await tl.getAttribute('data-out');
        await pg.screenshot({ path: path.join(SHOTS, `${tag}-b5-breakers.png`) });
        await tapLoc(tl); const back = await sw(pg, k);
        smallsB5.push(...(await smallInSheet(pg)).map((x) => `breakers' sheet: ${x.c} ${x.w}x${x.h}`));
        ok(cbs.length >= 4 && cbs.every((i) => s.tiles.includes(i)) && !s.secs && s.heads.length >= 1 && before === 'IN' && mid === 'OUT' && mark === '' && back === 'IN',
          `${tag} breakers: a group button of ${tb.n} opens ${s.tiles.length} tiles under ${s.heads.length} bus rows (${s.heads.join(' / ')}), no section per breaker; a tap on ${id}'s tile pulls it (${before} -> ${mid}, data-out), a second pushes it in (${back})`);
      } else console.log(`note ${tag}: no group button of breakers here (each breaker has its own)`);
      await closeAll(pg);
    }
    {   // every ad hoc cluster: at most NEAR_CAP elements in its sheet (beside a wheel's keys); past that a note and a zoom that frames them
      const capBad = []; let big = null;
      for (const v of await views(pg)) {
        await closeAll(pg); await view(pg, v);
        const hs = await pg.evaluate(() => { window.__flight.hits(); return [...document.querySelectorAll('.fl-hit[data-group="near"]')].map((e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return document.elementFromPoint(x, y) === e ? { x, y, n: e.dataset.ids.split(' ').length, ids: e.dataset.ids.split(' ') } : null; }).filter(Boolean); });
        if (!hs.length) continue;
        const h = hs.reduce((a, b) => (b.n > a.n ? b : a));
        await tap(pg, o, h);
        const cap = await nearCapped(pg), u = await pg.evaluate(() => ({ note: (document.querySelector('.fl-sheet .fl-sheet-note') || {}).textContent || '', zoom: !!document.querySelector('.fl-sheet [data-zoom]'), title: (document.querySelector('.fl-sheet h2') || {}).textContent || '' }));
        if (cap) capBad.push(`${viewName(v)}: ${cap}`);
        if (h.n > NEAR_CAP && !(u.zoom && u.note.includes(String(h.n)))) capBad.push(`${viewName(v)}: ${h.n} elements, note «${u.note}», zoom ${u.zoom}`);
        if (!big || h.n > big.n) big = { ...h, v };
      }
      await closeAll(pg);
      ok(!capBad.length, `${tag} every ad hoc cluster's sheet lists at most ${NEAR_CAP} elements nearest the finger (biggest cluster ${big ? `${big.n} at ${viewName(big.v)}` : 'none'}) ${capBad.slice(0, 4).join('; ')}`);
      if (big && big.n > NEAR_CAP) {
        // the note says the zoom brings the buttons of every element of the cluster (decision ق56): each zoom of the sheet closes it,
        // moves the camera to a real view (not one flat colour), lays out buttons of at least 44x44 only, and together they give
        // every element of the cluster a button that lists it, the ones the sheet left out included
        await view(pg, big.v); await tap(pg, o, big);
        const shown = (await st(pg)).sheet || [], p0 = await pg.evaluate(() => JSON.stringify(window.__flight.rig.pose()));
        const note = await pg.evaluate(() => (document.querySelector('.fl-sheet .fl-sheet-note') || {}).textContent || '');
        await pg.screenshot({ path: path.join(SHOTS, `${tag}-b5-near.png`) });
        const zs = await zoomsIn(pg), reached = new Map(), zbad = [];
        for (const zz of zs) {
          if (!(await st(pg)).sheet) { await closeAll(pg); await view(pg, big.v); await tap(pg, o, big); }
          await pg.locator(`.fl-sheet [data-zoom="${zz.i}"]`).click(); await settle(pg);
          const z = await pg.evaluate(() => ({ sheet: window.__flight.state().sheet, pose: JSON.stringify(window.__flight.rig.pose()), hits: window.__flight.hits().map((h) => ({ kind: h.kind, ids: h.ids, w: h.width, h: h.height })) }));
          const col = await variety(pg);
          for (const h of z.hits) for (const id of h.ids) if (!reached.has(id) || h.kind === 'one') reached.set(id, h.kind);
          const small = z.hits.filter((h) => h.w < 43.5 || h.h < 43.5).length;
          if (z.sheet || z.pose === p0 || small || col < MIN_COLOURS) zbad.push(`«${zz.label}»: sheet ${JSON.stringify(z.sheet)}, moved ${z.pose !== p0}, ${small} small buttons, ${col} colours`);
          await pg.screenshot({ path: path.join(SHOTS, `${tag}-b5-near-zoom${zz.i ? `-${zz.i}` : ''}.png`) });
        }
        const unlisted = big.ids.filter((id) => !shown.includes(id)), missing = big.ids.filter((id) => !reached.has(id));
        const own = big.ids.filter((id) => reached.get(id) === 'one').length;
        ok(zs.length >= 1 && /كبّر المنطقة/.test(note) && !zbad.length && !missing.length,
          `${tag} the ${zs.length} zoom(s) of a ${big.n}-element cluster's sheet (${zs.map((z) => z.label).join(' / ')}) keep the note's promise: all ${big.n} elements get a button there (${own} their own), the ${unlisted.length} left out of the sheet included; missing ${JSON.stringify(missing)} ${zbad.join('; ')}`);
        await closeAll(pg);
      }
    }
    await powerUp();
    {   // the manual electric trim from the combined control (ق52): both halves held together, the trim wheel moves, both back to OFF
      await closeAll(pg);
      const a = byId.get('met_trim_a'), bb = byId.get('met_trim_b'), t = await findTarget(pg, a);
      if (t) { await tap(pg, o, t); if (t.kind !== 'one') await throughChooser(pg, a); }
      const bt = pg.locator('.fl-sheet .fl-met [data-met="NOSE UP"]');
      if (!t || !(await bt.count())) ok(false, `${tag} MET: no combined control in the sheet a tap on a half opens (${t && t.kind}, ${JSON.stringify((await st(pg)).sheet)})`);
      else {
        const t0 = await pg.evaluate(() => window.__flight.sys.out.trim), A = await snapP(pg);
        await pressOn(pg, bt, 1000);
        const mid = { a: await sw(pg, a.state_key), b: await sw(pg, bb.state_key), t: await pg.evaluate(() => window.__flight.sys.out.trim) }, M = await snapP(pg);
        await pg.screenshot({ path: path.join(SHOTS, `${tag}-b5-met.png`) });
        await pg.mouse.up(); await pg.waitForTimeout(150);
        const rel = [await sw(pg, a.state_key), await sw(pg, bb.state_key)];
        const jw = verdict(a, A, M, await snapP(pg));   // both halves held: the trim moves the way they say (CRG p117), then stops
        ok(mid.a === 'NOSE UP' && mid.b === 'NOSE UP' && mid.t !== t0 && same(rel, ['OFF', 'OFF']) && !jw, `${tag} MET held from the combined control: both halves ${mid.a}/${mid.b}, trim ${t0} -> ${mid.t}, both ${rel.join('/')} when let go ${jw}`);
      }
      await closeAll(pg);
    }
    {   // the keys on the left wheel: the zoom of their sheet frames them, and then each has a button of its own, at least 44x44
      await closeAll(pg);
      const ids = ROWS.filter((c) => c.group === 'wheel_left').map((c) => c.id), t = await findTarget(pg, byId.get('met_trim_a'));
      if (t) { await tap(pg, o, t); if (t.kind !== 'one') await throughChooser(pg, byId.get('met_trim_a')); }
      // from the seat a key of the wheel shares its sheet with the breakers seen beside it (they stand under the switch panel, Figure 7-2
      // items 31-38): the sheet then has a zoom for the panel and one for the wheel's keys, so the one that frames this key is taken
      const zb = pg.locator('.fl-sheet [data-zoom-ids~="met_trim_a"]');
      if (!t || !(await zb.count())) ok(false, `${tag} wheel keys: no zoom in the sheet a tap on a MET half opens (${JSON.stringify((await st(pg)).sheet)})`);
      else {
        const sheet0 = (await st(pg)).sheet;
        await zb.click();
        await pg.waitForFunction(() => !window.__flight.rig.moving, null, { timeout: BUSY }); await pg.waitForTimeout(150);
        const z = await pg.evaluate((ids) => { const hs = window.__flight.hits(); return { sheet: window.__flight.state().sheet, focus: window.__flight.rig.focusIds, own: ids.map((id) => { const h = hs.find((x) => x.kind === 'one' && x.ids[0] === id); return h ? `${id} ${Math.round(h.width)}x${Math.round(h.height)}` : `${id} none`; }), small: hs.filter((h) => h.width < 43.5 || h.height < 43.5).length }; }, ids);
        await pg.screenshot({ path: path.join(SHOTS, `${tag}-b5-yoke-keys.png`) });
        ok(!z.sheet && z.own.every((x) => !x.endsWith('none')) && !z.small, `${tag} wheel keys: the zoom of their sheet gives each its own button (${z.own.join(', ')}; tapped ${t.kind} ${t.group} at ${viewName(t.view)}, sheet ${JSON.stringify(sheet0)}, framed ${JSON.stringify(z.focus)})`);
        // and one of them works from there: PTT on the left wheel held from its own button
        const pt = (await targets(pg, 'ptt_left')).find((x) => x.kind === 'one');
        let held = null, rel = null;
        if (pt) { await pg.mouse.move(pt.x, pt.y); await pg.mouse.down(); await pg.waitForTimeout(250); held = await pg.evaluate((k) => window.__flight.sys.held(k), byId.get('ptt_left').state_key); await pg.mouse.up(); await pg.waitForTimeout(100); rel = await pg.evaluate((k) => window.__flight.sys.held(k), byId.get('ptt_left').state_key); }
        ok(held && !rel, `${tag} wheel keys: after the zoom the left PTT is held from its own button (${held}, then ${rel})`);
      }
      await closeAll(pg);
    }
    {   // the sheet a tap on the wheel opens at the wheels' view (decision ق56): one zoom for the panel elements around it (wheels
      // hidden) and one per wheel for its keys; each a real view (not one flat colour); at a wheel's zoom each of its keys has a button
      // of its own, at least 44x44, that its own centre reaches; PTT is then held from it
      await closeAll(pg);
      const yv = (await views(pg)).find((v) => v.preset === 'yoke');
      let res = null;
      if (yv) {
        await view(pg, yv);
        const t = (await targets(pg, 'yoke')).sort((a, b) => b.own - a.own)[0];
        if (t) {
          await tap(pg, o, t);
          const zs = await zoomsIn(pg), bad = [], keysSeen = [], colours = [];
          for (const zz of zs) {
            if (!(await st(pg)).sheet) { await closeAll(pg); await view(pg, yv); await tap(pg, o, t); }
            await pg.locator(`.fl-sheet [data-zoom="${zz.i}"]`).click(); await settle(pg);
            const col = await variety(pg);
            const keys = zz.ids.filter((id) => id !== 'yoke' && byId.get(id) && /^wheel_/.test(byId.get(id).group || ''));
            const z = await pg.evaluate((keys) => {
              const hs = window.__flight.hits(), L = document.querySelector('.fl-hitlayer').getBoundingClientRect(), rs = window.__flight.rects();
              return keys.map((id) => {
                const h = hs.find((x) => x.kind === 'one' && x.ids[0] === id), r = rs.find((x) => x.id === id && x.visible);
                const el = r ? document.elementFromPoint(L.left + r.x + r.w / 2, L.top + r.y + r.h / 2) : null, hb = el && el.closest('.fl-hit');
                return { id, own: h ? `${Math.round(h.width)}x${Math.round(h.height)}` : null, small: !!h && (h.width < 43.5 || h.height < 43.5), centre: hb ? hb.dataset.ids : el ? String(el.className || el.tagName) : 'off' };
              });
            }, keys);
            for (const k of z) { keysSeen.push(k.id); if (!k.own || k.small || k.centre !== k.id) bad.push(`${k.id}: own ${k.own}, centre on ${k.centre}`); }
            // a flat view = few colours AND an element of the zoom not seen (the camera inside a wheel or a panel: the old mixed frame
            // gave 5 colours and the keys' centres on the wheel's button). A close-up of one dark element (the hand mic alone, the
            // panel zoom of the cluster round the right wheel) has few colours too, but its element is there, under its own button
            const unseen = await pg.evaluate((ids) => {
              window.__flight.hits();
              const L = document.querySelector('.fl-hitlayer').getBoundingClientRect(), rs = window.__flight.rects();
              return ids.filter((id) => !rs.some((r) => {
                if (r.id !== id || !r.visible) return false;
                const x = L.left + r.x + r.w / 2, y = L.top + r.y + r.h / 2;
                if (x <= L.left || y <= L.top || x >= L.right || y >= L.bottom) return false;
                const hb = document.elementFromPoint(x, y)?.closest('.fl-hit');
                return !!hb && hb.dataset.ids.split(' ').includes(id);
              }));
            }, zz.ids.filter((id) => id !== 'yoke'));
            if (col < MIN_COLOURS && unseen.length) bad.push(`«${zz.label}»: ${col} colours and ${unseen.length} of its elements not seen (${unseen.slice(0, 4)}): a flat view`);
            colours.push(`«${zz.label}» ${col}`);
            await pg.screenshot({ path: path.join(SHOTS, `${tag}-yoke-zoom-${zz.i}.png`) });
            if (keys.includes('ptt')) {   // PTT held from its own button there
              const pt = (await targets(pg, 'ptt')).find((x) => x.kind === 'one');
              let held = null, rel = null;
              if (pt) { await pg.mouse.move(pt.x, pt.y); await pg.mouse.down(); await pg.waitForTimeout(250); held = await pg.evaluate((k) => window.__flight.sys.held(k), byId.get('ptt').state_key); await pg.mouse.up(); await pg.waitForTimeout(100); rel = await pg.evaluate((k) => window.__flight.sys.held(k), byId.get('ptt').state_key); }
              if (!held || rel) bad.push(`ptt: held ${held}, after ${rel}`);
            }
          }
          const wheelKeys = ROWS.filter((c) => /^wheel_/.test(c.group || '')).map((c) => c.id);
          res = { zs, bad, colours, missing: wheelKeys.filter((id) => !keysSeen.includes(id)), how: `${t.kind} ${t.group || ''}`.trim() };
        }
      }
      ok(res && res.zs.length >= 2 && !res.bad.length && !res.missing.length,
        `${tag} the wheel's sheet (tapped ${res && res.how}) zooms ${res ? res.zs.map((z) => `«${z.label}»`).join(', ') : 'none'}: real views (${res ? res.colours.join(', ') : ''} colours), each wheel key its own button at its centre, PTT held there ${res ? `${res.bad.join('; ')} missing ${JSON.stringify(res.missing)}` : ''}`);
      await closeAll(pg);
    }
    {   // the card never covers the scene (decision ق57): it opens over the mode panel, the stage keeps its size, no visible element's
      // centre inside the stage is under it, and with a card open the next element is one tap away, also the one nearest the stage's
      // bottom start corner (where the card used to sit: the review of B5 found cws's centre under it after the wheel's zoom at 1280)
      const snap = await pg.evaluate(() => window.__flight.sys.serialize()), res = [];
      const stepIds = ROWS.filter((c) => kindOf(c) === 'press' || (kindOf(c) === 'positions' && !springOnly(c))).map((c) => c.id);
      const stageSize = () => pg.evaluate(() => { const r = document.querySelector('.fl-stage').getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; });
      for (const v of (await views(pg)).filter((v) => v.part === 0)) {   // the first part of every view of the bar
        await closeAll(pg); await view(pg, v);
        const size0 = await stageSize();
        const ones = await pg.evaluate((ok) => {   // own buttons of elements a tap steps or presses (no sheet), nearest that corner first
          window.__flight.hits();
          const L = document.querySelector('.fl-hitlayer').getBoundingClientRect(), out = [];
          for (const el of document.querySelectorAll('.fl-hit[data-kind="one"]')) {
            const id = el.dataset.ids; if (!ok.includes(id)) continue;
            const r = el.getBoundingClientRect(), x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2);
            if (x < L.left + 1 || y < L.top + 1 || x > L.right - 1 || y > L.bottom - 1 || document.elementFromPoint(x, y) !== el) continue;
            out.push({ id, x, y, d: Math.hypot(L.right - x, L.bottom - y) });   // the card's host is RTL: inline start = the right
          }
          return out.sort((a, b) => a.d - b.d);
        }, stepIds);
        if (ones.length < 2) continue;   // (the wheels' view on a phone: its keys are reached through the zoom above)
        const A = ones[ones.length - 1], B = ones[0];
        await tap(pg, o, A); await pg.waitForTimeout(120);
        const c1 = (await st(pg)).card, size1 = await stageSize();
        const cover = await pg.evaluate(() => {
          window.__flight.hits();
          const card = document.querySelector('.fl-card:not([hidden])'), L = document.querySelector('.fl-hitlayer').getBoundingClientRect();
          if (!card) return { open: false, n: 0, under: [] };
          const C = card.getBoundingClientRect(), under = []; let n = 0;
          for (const r of window.__flight.rects()) {
            if (!r.visible) continue;
            const x = L.left + r.x + r.w / 2, y = L.top + r.y + r.h / 2;
            if (x <= L.left + 1 || y <= L.top + 1 || x >= L.right - 1 || y >= L.bottom - 1) continue;   // strictly inside the stage
            n++;
            const el = document.elementFromPoint(x, y);
            if ((x > C.left && x < C.right && y > C.top && y < C.bottom) || (el && el.closest('.fl-card'))) under.push(r.id);
          }
          return { open: true, n, under };
        });
        await tap(pg, o, B); await pg.waitForTimeout(120);
        const c2 = (await st(pg)).card;
        await pg.screenshot({ path: path.join(SHOTS, `${tag}-card-${viewName(v)}.png`) });
        const bad = [];
        if (c1 !== A.id || !cover.open) bad.push(`a tap on ${A.id} opened ${c1 || 'no card'}`);
        if (cover.under.length) bad.push(`${cover.under.length} of ${cover.n} centres under the card: ${cover.under.slice(0, 5).join(',')}`);
        if (size1 !== size0) bad.push(`the stage went ${size0} -> ${size1}`);
        if (c2 !== B.id) bad.push(`with ${A.id}'s card open, one tap on ${B.id} (nearest the old card's corner) gave ${c2 || 'no card'}`);
        res.push({ v: viewName(v), bad: bad.join('; '), n: cover.n });
      }
      await closeAll(pg);
      await pg.evaluate((s) => window.__flight.sys.restore(s), snap);
      ok(res.length >= 3 && res.every((r) => !r.bad), `${tag} the card over the mode panel, never over the scene (ق57): ${res.map((r) => `${r.v}: ${r.bad || `0 of ${r.n} centres under it, next element one tap`}`).join(' | ')}`);
    }
    {   // the MFD's map joystick: range + in its sheet, its PAN push, then the pad moves the map pointer and stops when let go.
      // It acts only on a page that draws a map (ق48): on the power-up page its sheet says so and a turn does nothing; then ENT,
      // as a pilot does, and the navigation map takes it.
      await closeAll(pg);
      const c = byId.get('mfd_joystick'), sec = `.fl-sheet .fl-sec[data-id="${c.id}"]`;
      {
        const open0 = await openSheetOf(pg, c), page0 = await pg.evaluate(() => window.__flight.sys.out.av.mfd.page.id);
        const r0 = await pg.evaluate(() => window.__flight.sys.out.av.mfd.map.range_nm), plus0 = pg.locator(`${sec} .fl-step[aria-label*="أكبر"]`);
        if (open0 && (await plus0.count())) await tapLoc(plus0.first());
        const r1 = await pg.evaluate(() => window.__flight.sys.out.av.mfd.map.range_nm);
        const out0 = open0 ? ((await pg.locator(`${sec} .fl-out`).first().textContent()) || '').trim() : '', txt0 = open0 ? await pg.locator(sec).first().textContent() : '';
        ok(open0 && page0 === 'power_up' && r1 === r0 && /---/.test(out0) && txt0.includes('هذه الصفحة بلا خريطة'),
          `${tag} MFD joystick on the power-up page: its sheet reads «${out0}» and says there is no map here, and + leaves the range at ${r0} -> ${r1} NM (page ${page0})`);
        await closeAll(pg);
        await pg.evaluate(() => window.__flight.press('mfd_ent'));
        await pg.waitForFunction(() => window.__flight.sys.out.av.mfd.page.id === 'nav_map', null, { timeout: 5000 });
      }
      const open = await openSheetOf(pg, c);
      const map = () => pg.evaluate(() => { const m = window.__flight.sys.out.av.mfd.map; return { r: m.range_nm, pan: !!m.pan, p: JSON.stringify(m.pointer) }; });
      const m0 = await map(), plus = pg.locator(`${sec} .fl-step[aria-label*="أكبر"]`);
      if (open && (await plus.count())) await tapLoc(plus.first());
      const m1 = await map(), push = pg.locator(`${sec} .fl-push`);
      if (open && (await push.count())) await tapLoc(push.first());
      const m2 = await map(), pressed = open && (await push.count()) ? await push.first().getAttribute('aria-pressed') : null;
      const pad = pg.locator(`${sec} .fl-joy`);
      let m3 = m2, m4 = m2;
      if (open && (await pad.count())) {
        await pad.scrollIntoViewIfNeeded(); const r = await pad.boundingBox(), cx = r.x + r.width / 2, cy = r.y + r.height / 2, ex = r.x + r.width * 0.95;
        if (o.touch) {   // a real touch drag (CDP): Playwright's mouse in a touch page is not a finger
          const cdp = await pg.context().newCDPSession(pg);
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] });
          for (let i = 1; i <= 4; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + (ex - cx) * i / 4, y: cy }] });
          await pg.waitForTimeout(600);
          await pg.screenshot({ path: path.join(SHOTS, `${tag}-b5-joystick.png`) });
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          await cdp.detach();
        } else {
          await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(ex, cy, { steps: 4 }); await pg.waitForTimeout(600);
          await pg.screenshot({ path: path.join(SHOTS, `${tag}-b5-joystick.png`) });
          await pg.mouse.up();
        }
        await pg.waitForTimeout(150); m3 = await map(); await pg.waitForTimeout(500); m4 = await map();
      }
      ok(open && m1.r > m0.r && !m0.pan && m2.pan && pressed === 'true' && m3.p !== m2.p && m4.p === m3.p,
        `${tag} MFD joystick from its sheet: range ${m0.r} -> ${m1.r} NM, PAN ${m0.pan} -> ${m2.pan} (aria-pressed ${pressed}), the pad moves the pointer (${m2.p} -> ${m3.p}) and it stops when let go (${m4.p === m3.p})`);
      if (open && (await push.count())) await tapLoc(push.first());   // PAN off again
      await closeAll(pg);
    }
    {   // every knob push: its sheet's push button counts one push (sys.sw[key + ".push"]), whatever it then does
      const bad = [], list = ROWS.filter((c) => c.positions && !Array.isArray(c.positions) && c.positions.push && (!c.variant || c.variant === '2023+'));
      for (const c of list) {
        const open = await openSheetOf(pg, c), loc = pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"] .fl-push`);
        if (!open || !(await loc.count())) { bad.push(`${c.id}: no push button in its sheet`); continue; }
        const k = c.state_key + '.push', n0 = await sw(pg, k), A = await snapP(pg);
        await tapLoc(loc.first()); await pg.waitForTimeout(60);
        const n1 = await sw(pg, k);
        if (n1 !== n0 + 1) bad.push(`${c.id}: ${k} ${n0} -> ${n1}`);
        else { await settleSim(pg, c); const jw = verdict(c, A, null, await snapP(pg)); if (jw) bad.push(`${c.id}: ${jw}`); }
        smallsB5.push(...(await smallInSheet(pg)).map((x) => `${c.id} push: ${x.c} ${x.w}x${x.h}`));
      }
      await closeAll(pg);
      ok(!bad.length, `${tag} the ${list.length} knob pushes, each from its sheet's push button and judged by what it does ${bad.slice(0, 6).join('; ')}`);
    }
    await powerDown();
    ok(!smallsB5.length, `${tag} step B5 sheets (breakers, MET, joystick, pushes): every control at least 44x44 ${smallsB5.slice(0, 6).join('; ')}`);

    // ---- 2017-2022: the standby instruments, their knob, the variant saved, the systems kept
    {
      await closeAll(pg);
      const keep = await pg.evaluate(() => ({ bat: window.__flight.sys.sw['elec.bat'], sel: window.__flight.sys.sw['fuel.selector'], trim: window.__flight.sys.sw['ctl.trim'] }));
      await pg.selectOption('.fl-panel [data-var]', '2017-2022');
      await pg.waitForTimeout(150);
      const s = await st(pg), saved = await pg.evaluate(() => localStorage.getItem('birjis-ck-var'));
      const kept = await pg.evaluate(() => ({ bat: window.__flight.sys.sw['elec.bat'], sel: window.__flight.sys.sw['fuel.selector'], trim: window.__flight.sys.sw['ctl.trim'] }));
      ok(s.variant === '2017-2022' && saved === '2017-2022' && s.mode.variant === '2017-2022' && same(keep, kept), `${tag} 2017-2022: switched, saved under birjis-ck-var, switches kept ${JSON.stringify(kept)}`);
      const ids = new Set();   // every element with a hit button at some view
      for (const v of await views(pg)) { await view(pg, v); for (const i of await pg.evaluate(() => window.__flight.hits().flatMap((h) => h.ids))) ids.add(i); }
      const sbReach = [];
      for (const id of ['sb_asi', 'sb_ai', 'sb_alt', 'sb_alt_baro']) if (ids.has(id) || (await findTarget(pg, byId.get(id)))) sbReach.push(id);
      const gi = await pg.evaluate(() => window.__flight.focus(['gi275', 'gi275_knob']));
      ok(sbReach.length === 4 && !ids.has('gi275') && !ids.has('gi275_knob') && gi === false, `${tag} 2017-2022: the three standby dials and their knob have hit buttons (${sbReach.join(' ')}), the GI 275 none`);
      const bad2 = [], smalls2 = [];
      pg._judge = true;
      for (const c of vr('2017-2022').filter((c) => c.variant === '2017-2022')) { const why = await activate(pg, o, c, smalls2); if (why) bad2.push(`${c.id} (${why})`); }
      pg._judge = false;
      for (const id of ['sb_asi', 'sb_ai', 'sb_alt']) {   // a dial's own button shows its card; a group button that holds it lists it
        await closeAll(pg); const t = await findTarget(pg, byId.get(id), { prefer: true }); if (t) await tap(pg, o, t);
        const cs = await st(pg);
        if (!t || (t.kind === 'one' ? cs.card !== id : !(cs.sheet && cs.sheet.includes(id)))) bad2.push(`${id} (${t ? t.kind : 'no button'}: card ${cs.card}, sheet ${JSON.stringify(cs.sheet)})`);
      }
      await closeAll(pg);
      ok(!bad2.length && !smalls2.length, `${tag} 2017-2022: sb_alt_baro turns nav.sb_baro from its sheet, the dials show their cards ${bad2.join('; ')} ${smalls2.join('; ')}`);
      const drawn = await pg.evaluate(() => { const st = window.__flight.cockpit.stats(); return st.meshes; });
      ok(drawn > 0 && (await pg.evaluate('window.__flight.render()')).calls <= 100, `${tag} 2017-2022: draw calls still <= 100`);
      await pg.screenshot({ path: path.join(SHOTS, `${tag}-panel-2017-2022.png`) });
    }

    // ---- leave: the memory comes back
    {
      await closeAll(pg);
      await pg.click('.fl-bar [data-leave]');
      await pg.waitForFunction('window.__flight.screen === "start"', null, { timeout: 5000 });
      const L = await pg.evaluate('window.__flight.lastLeave'), gone = await pg.evaluate('!document.querySelector(".fl-app") && !document.documentElement.classList.contains("fl-lock") && location.hash === "" && !document.querySelector("main").inert && document.activeElement === document.querySelector("[data-enter]")');
      ok(L && L.same && same(L.start, L.end), `${tag} leave: renderer.info.memory back to its start ${JSON.stringify(L)}`);
      ok(gone, `${tag} leave: the cockpit screen is gone, the page scrolls and takes the focus again (on the cockpit card)`);
      // the saved variant opens next time
      await enter(pg);
      const v = await pg.evaluate(() => [window.__flight.state().variant, document.querySelector('.fl-panel [data-var]').value]);
      ok(same(v, ['2017-2022', '2017-2022']), `${tag} re-enter: the saved variant 2017-2022 is back`);
      await pg.goBack(); await pg.waitForFunction('window.__flight.screen === "start"', null, { timeout: 5000 });
      const L2 = await pg.evaluate('window.__flight.lastLeave');
      ok(L2 && L2.same, `${tag} the browser's back button leaves the cockpit and frees it too`);
    }
    ok(pg._ck === 0, `${tag} visitor: no /api/cockpit/1 request`);
    ok(!pg._errs.length, `${tag}: no console or page error ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();
  }

  // ---- the five modes (1280x800): a visitor sees the lock, a subscriber runs them
  if (!ONLY || ONLY === 'modes') {
    const o = DESK;
    const pv = await open({ ...o, paid: false });
    await enter(pv);
    const res = {};
    for (const m of ['explore', 'quiz', 'sim', 'fail']) { await mode(pv, m); await pv.waitForTimeout(100); res[m] = await pv.evaluate(() => ({ locked: !!document.querySelector('.fl-modebox .locked'), buy: (document.querySelector('.fl-modebox .locked a') || {}).getAttribute?.('href') || '' })); }
    // the checklist is a view of the bar: the code box's link opens over the scene, which stays where it was
    await pv.click('.fl-views [data-view="check"]'); await pv.waitForFunction('window.__flight.over() === "lock"', null, { timeout: 20000 });
    res.check = await pv.evaluate(() => ({ locked: !!document.querySelector('.fl-over .locked') && window.__ck.state().view === 'explore', buy: (document.querySelector('.fl-over .locked a') || {}).getAttribute?.('href') || '' }));
    await pv.keyboard.press('Escape'); await pv.waitForFunction('!window.__flight.over()', null, { timeout: 5000 });
    ok(!res.explore.locked && ['quiz', 'check', 'sim', 'fail'].every((m) => res[m].locked && res[m].buy === '/account/?next=%2Fc172%2Fflight%2F#code'), `visitor: explore open, the four others locked with the link to the code box ${JSON.stringify(res)}`);
    // the MFD checklists without a file (a visitor): CHKLIST dim and dead, the page (large FMS knob) says NO CHECKLIST FILE, the card says why
    {
      const m = await mfdChk(pv);
      const k0 = await m.f((id) => window.__flight.sys.out.av.mfd.softkeys[+id.split('_')[2] - 1], m.key);
      await m.f((id) => window.__flight.press(id), m.key);
      const p0 = await m.page();
      await m.f(() => window.__flight.turn('mfd_fms_outer', 4));
      const w = await m.words(), K = await m.K();
      await m.f((id) => window.__flight.card(id), m.key);
      const x = await pv.evaluate(() => (document.querySelector('.fl-card [data-extra]') || {}).textContent || '');
      ok(k0.label === 'CHKLIST' && !k0.enabled && p0 === 'nav_map' && (await m.page()) === 'checklist' && !K.available && w.includes('NO CHECKLIST FILE') && /تنفتح بكود قسم سيسنا 172/.test(x) && x.includes('NO CHECKLIST FILE'),
        `visitor MFD checklists: CHKLIST dim (${k0.enabled}) and dead (${p0}), the page says NO CHECKLIST FILE (${w.filter((t) => /CHECKLIST/.test(t)).join(' | ')}), the card: «${x.slice(0, 60)}…»`);
      await m.f(() => { window.__flight.press('mfd_softkey_10'); for (const id of ['avn_bus1', 'avn_bus2', 'master_alt', 'master_bat']) window.__flight.set(id, 'OFF'); });
    }
    ok(pv._ck === 0, 'visitor: the subscriber texts are never asked for');
    ok(!pv._errs.length, `visitor modes: no console or page error ${pv._errs.slice(0, 3).join(' | ')}`);
    await pv.context().close();

    const pp = await open({ ...o, paid: true });
    await enter(pp);
    await pp.waitForFunction('window.__flight.state().mode.texts === "ready"', null, { timeout: 10000 });
    await mode(pp, 'quiz'); await pp.waitForTimeout(100);
    const q = await pp.evaluate(() => ({ s: window.__flight.state().mode.quiz, h: (document.querySelector('.fl-modebox h3') || {}).textContent || '' }));
    ok(q.s && q.s.ids.length === 10 && /أين/.test(q.h), `subscriber quiz: 10 questions («${q.h}»)`);
    {   // the mode box writes classes, never style attributes (flight.css styles them)
      const qs = await pp.evaluate(() => { const e = document.querySelector('.fl-modebox .fl-qz-en'); return { styled: document.querySelectorAll('.fl-modebox [style]').length, en: !!e, align: e ? getComputedStyle(e).textAlign : '' }; });
      ok(!qs.styled && qs.en && qs.align === 'end', `subscriber quiz: no style attribute in the mode box, the English name aligned by .fl-qz-en ${JSON.stringify(qs)}`);
    }
    // answer the first question with a real tap on the right element
    {
      const need = q.s.ids[0], el = ROWS.find((c) => c.hotspot === need && (!c.variant || c.variant === '2023+'));
      const t = el && (await findTarget(pp, el));
      if (t) await tap(pp, o, t);
      if (t && t.kind === 'group') await pp.click(`.fl-sheet .fl-sec[data-id="${el.id}"] .fl-pick`);   // the quiz's chooser for a group target
      await pp.waitForTimeout(150);
      const q2 = await pp.evaluate(() => window.__flight.state().mode.quiz);
      const s = await sw(pp, el ? el.state_key : 'x');
      ok(t && q2 && q2.score === 1 && q2.i === 1, `subscriber quiz: a tap on the right element scores (${need} via ${el && el.id}: ${JSON.stringify(q2 && { i: q2.i, score: q2.score })}, element state ${JSON.stringify(s)})`);
    }
    await mode(pp, 'check'); await pp.waitForTimeout(200);
    const ck = await pp.evaluate(() => ({ s: window.__flight.state().mode.check, step: (document.querySelector('.fl-ckstep') || {}).textContent || '', lit: window.__flight.cockpit.highlights().step }));
    ok(ck.s && ck.s.n === 3 && ck.s.ids.length > 0 && /خطوة تجريبية 1/.test(ck.step) && same(ck.lit, ck.s.ids), `subscriber checklist: the stub's steps, the step's elements lit ${JSON.stringify(ck.s)}`);
    {
      const cs = await pp.evaluate(() => ({ styled: document.querySelectorAll('.fl-modebox [style]').length, words: document.querySelector('.fl-modebox').textContent }));
      ok(!cs.styled && /للتعليم فقط/.test(cs.words) && /استخدم دائماً قائمة POH/.test(cs.words), 'subscriber checklist: no style attribute in the mode box, the training notice is there');
    }
    {
      // like a user: its hit button, or the sheet of the group button that holds it
      const c = byId.get(ck.s.ids[0]), why = await activate(pp, o, c, []);
      await pp.waitForTimeout(150);
      const s2 = await pp.evaluate(() => window.__flight.state().mode.check), card = (await st(pp)).card;
      // the stub's three steps are not the real list: no wanted position is known, so nothing ticks but the student (review eyes1)
      ok(!why && s2.how === 'hand' && !s2.done.length, `subscriber checklist: operating ${c.id} from its hit button (or its group's sheet) is not a tick ${JSON.stringify(s2)} ${why}`);
      // the card docks over the mode panel (ق57), so the step's own element opens none: the step's line stays in view
      ok(card === null, `subscriber checklist: a tap on the step's element opens no card over the checklist (card ${card})`);
      await closeAll(pp);
      await pp.click('.fl-modebox [data-ck-tick]');
      const s3 = await pp.evaluate(() => ({ ...window.__flight.state().mode.check, line: document.querySelector('.fl-tick').textContent, own: document.querySelector('[data-ck-tick]').hidden, at: !!document.activeElement.closest('[data-ck-next]') }));
      ok(s3.done.includes(0) && s3.how === 'done' && /تمّ/.test(s3.line) && s3.own && s3.at, `subscriber checklist: «تمّ» ticks it, and gives its place and the focus to «التالي» ${JSON.stringify(s3)}`);
    }
    await closeAll(pp);
    await mode(pp, 'sim'); await pp.waitForTimeout(200);
    const sim = await pp.evaluate(() => ({ sv: window.__flight.state().mode.simView, sliders: document.querySelectorAll('.fl-modebox .sims input[type=range]').length }));
    ok(sim.sv && sim.sv.source === 'sim' && sim.sliders === 6, `subscriber simulation: the sliders and the simulated view ${JSON.stringify(sim.sv && sim.sv.air)}`);
    {   // the simulated airspeed goes through the same indicated-airspeed function as the explore view: the alternate static
        // source's table while ALT STATIC AIR is ON, 0 with the pitot blocked; the displays get it
      const r = await pp.evaluate(() => {
        const F = window.__flight, P = F.P, sv = () => F.state().mode.simView, flaps = Number(F.sys.out.flaps_deg) || 0;
        const ias0 = sv().air.ias_kt, slider = Number(document.querySelector('.fl-modebox input[data-k="ias"]').value);
        F.set('alt_static', 'ON'); const alt = sv(), want = P.kiasFromKcas(P.kcasFromKias(slider, flaps, false), flaps, true);
        F.sys.fail('pitot_blocked', true); const blk = sv(), shown = F.view();
        F.sys.fail('pitot_blocked', false); F.set('alt_static', 'OFF');
        return { slider, ias0, alt: alt.air.ias_kt, sbAlt: alt.sb.ias_kt, applied: alt.altStaticApplied, want, blk: blk.air.ias_kt, sbBlk: blk.sb.ias_kt, shown: shown.air.ias_kt };
      });
      ok(Math.abs(r.ias0 - r.slider) < 1e-6 && Math.abs(r.alt - r.want) < 1e-6 && r.alt !== r.slider && r.sbAlt === r.alt && r.applied && r.blk === 0 && r.sbBlk === 0 && r.shown === 0,
        `subscriber simulation: IAS ${r.slider} kt; ALT STATIC ON -> ${r.alt && r.alt.toFixed(2)} kt (table ${r.want && r.want.toFixed(2)}); pitot blocked -> ${r.blk} on the PFD and the standby, the displays get ${r.shown}`);
    }
    await mode(pp, 'fail'); await pp.waitForTimeout(200);
    await pp.click('.fl-modebox [data-f="backup"]'); await pp.waitForTimeout(150);
    const fl = await pp.evaluate(() => ({ f: window.__flight.state().mode.fail, sw: window.__flight.sys.sw['disp.backup'], pressed: document.querySelector('.fl-modebox [data-f="backup"]').getAttribute('aria-pressed') }));
    ok(fl.f.backup && fl.sw === 'ON' && fl.pressed === 'true', `subscriber failures: DISPLAY BACKUP from the mode sets disp.backup ${JSON.stringify(fl)}`);
    await mode(pp, 'explore'); await pp.waitForTimeout(100);
    ok(!(await pp.evaluate('!!document.querySelector(".fl-modebox .locked")')) && pp._ck === 1, `subscriber: explore open, /api/cockpit/1 asked once (${pp._ck})`);
    // the spring position from the sheet's hold button (card → «تحكّم به بأزرار كبيرة»)
    {
      await closeAll(pp);
      const c = byId.get('stby_batt'), t = await findTarget(pp, c);
      await tap(pp, o, t); await closeAll(pp);   // a tap steps it (and shows the card); close and open its sheet from the card
      await tap(pp, o, t);
      await pp.click('.fl-card [data-control]'); await pp.waitForTimeout(100);
      const btn = pp.locator('.fl-sheet .fl-sec[data-id="stby_batt"] .fl-pos .fl-big', { hasText: 'TEST' });
      const r = await btn.boundingBox();
      await pp.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await pp.mouse.down(); await pp.waitForTimeout(150);
      const held = await sw(pp, 'elec.stby'); await pp.mouse.up(); await pp.waitForTimeout(100);
      const rel = await sw(pp, 'elec.stby');
      ok(held === 'TEST' && rel === 'OFF', `sheet hold: STBY BATT TEST while held, OFF when let go (${held} -> ${rel})`);
    }
    // a lever's tap opens its sheet in the place of its card: one close closes both, and «ما هذا؟» in its head brings the card (review eyes5)
    {
      await closeAll(pp);
      const c = byId.get('throttle'), now = async () => { const x = await st(pp); return [x.sheet && x.sheet.join(' '), x.card]; };
      await tap(pp, o, await findTarget(pp, c)); await pp.waitForTimeout(150); const a = await now();
      await pp.click('.fl-sheet [data-close]'); await pp.waitForTimeout(100); const b = await now();
      await tap(pp, o, await findTarget(pp, c)); await pp.waitForTimeout(150);
      await pp.click('.fl-sheet [data-about]'); await pp.waitForTimeout(100); const d = await now(), words = await pp.evaluate(() => document.querySelector('.fl-card').innerText);
      await pp.click('.fl-card [data-control]'); await pp.waitForTimeout(100); const e = await now();
      await pp.click('.fl-sheet [data-close]'); await pp.waitForTimeout(100); const f = await now();
      ok(same(a, ['throttle', null]) && same(b, [null, null]) && same(d, [null, 'throttle']) && /ماذا يفعل/.test(words) && same(e, a) && same(f, b),
        `subscriber: the throttle's sheet alone, closed by one close; «ما هذا؟» shows its card and the card leads back ${JSON.stringify([a, b, d, e, f])}`);
    }
    // the MFD checklists as a subscriber (stub lines): CHKLIST opens the page, ENT checks an item, a list is finished; the card's Arabic panel
    {
      await closeAll(pp);
      const m = await mfdChk(pp);
      await pp.waitForFunction(() => window.__flight.sys.out.av.mfd.chklist.available, null, { timeout: 10000 });
      const JA = await snapP(pp);
      await m.f((id) => window.__flight.press(id), m.key);
      const JB = await snapP(pp);
      const p1 = await m.page();
      // the page opens with the cursor on the current item (checklist_page.cursor_start): ENT checks it
      await m.f(() => window.__flight.press('mfd_ent'));
      const JC = await snapP(pp);
      const K1 = await m.K(), w1 = await m.words();
      // the same judge as the Node check (decision ق73): CHKLIST opens the page on the current item, ENT checks exactly it
      {
        const rowJ = (id) => JCTX.rows.find((r) => r.id === id);
        const j1 = CE.judge(rowJ(m.key), JA, JB, JCTX), j2 = CE.judge(rowJ('mfd_ent'), JB, JC, JCTX);
        ok(j1.ok && j1.effect && j2.ok && j2.effect, `subscriber MFD checklists, judged as in Node: ${j1.how} / ${j2.how}`);
      }
      await m.f((id) => window.__flight.card(id), 'mfd_ent'); await pp.waitForTimeout(100);
      const x1 = await pp.evaluate(() => { const e = document.querySelector('.fl-card [data-extra]'); return e ? { t: e.textContent, done: e.querySelectorAll('li[data-done]').length, cur: !!e.querySelector('li[aria-current]') } : null; });
      ok(p1 === 'checklist' && K1.ids.list === 'preflight_cabin' && K1.items[0].checked && K1.item === 1 && w1.includes('PREFLIGHT CABIN') && w1.includes('*CHECKLIST NOT FINISHED*')
        && x1 && x1.done === 1 && x1.cur && x1.t.includes('قائمة تجريبية preflight_cabin') && x1.t.includes('تنبيه تجريبي'),
        `subscriber MFD checklists: CHKLIST opens the page, ENT checks the first item (${JSON.stringify(K1.items.slice(0, 2).map((i) => i.checked))}), drawn ${w1.filter((t) => /CHECKLIST|CABIN/.test(t)).join(' | ')}; the card's panel ${JSON.stringify(x1 && { done: x1.done, cur: x1.cur })}`);
      for (let i = 0; i < 30 && !(await m.K()).finished; i++) await m.f(() => window.__flight.press('mfd_ent'));
      const K2 = await m.K(), w2 = await m.words();
      await m.f(() => window.__flight.press('mfd_ent'));
      const K3 = await m.K(); await m.f(() => window.__flight.press('mfd_ent'));
      const K4 = await m.K();
      ok(K2.finished && w2.includes('*Checklist Finished*') && w2.includes('GO TO NEXT CHECKLIST?') && K3.goNext && K4.ids.list === 'before_start' && !K4.finished,
        `subscriber MFD checklists: the list finished (*Checklist Finished*: ${w2.includes('*Checklist Finished*')}), ENT to GO TO NEXT CHECKLIST? (${K3.goNext}) and on to ${K4.ids.list}`);
      // the variant switch (review of B6-A): on 2017-2022 the first item of em_low_vacuum (that panel's only) checked, then 2023+: a list
      // of that panel's emergency group, nothing checked, ENT checks; back on 2017-2022 the checks of preflight_cabin are still there
      {
        const v0 = await m.f(() => window.__flight.state().variant);
        const go = async (v) => { await m.f((x) => window.__flight.variant(x), v); await pp.waitForFunction((x) => window.__flight.state().variant === x && window.__flight.sys.out.av.mfd.chklist.available, v, { timeout: 10000 }); await pp.waitForTimeout(300); };
        await go('2017-2022');
        await m.f(() => {
          const F = window.__flight, sk = () => F.sys.out.av.mfd.softkeys, K = () => F.sys.out.av.mfd.chklist, soft = (l) => F.press(`mfd_softkey_${sk().findIndex((k) => k.label === l) + 1}`);
          soft('EMERGCY'); F.turn('mfd_fms_inner', K().groups[K().group].listIds.indexOf('em_low_vacuum') - K().list); F.press('mfd_ent'); F.press('mfd_ent');
        });
        const V1 = await m.K();
        await go('2023+');
        const V2 = await m.K(), em2 = V2.groups.find((g) => g.id === 'emergency');
        await m.f(() => window.__flight.press('mfd_ent'));
        const V3 = await m.K(), w3 = await m.words();
        await go('2017-2022');
        await m.f(() => { const F = window.__flight, sk = F.sys.out.av.mfd.softkeys; F.press(`mfd_softkey_${sk.findIndex((k) => k.label === 'RETURN') + 1}`); });
        const V4 = await m.K();
        ok(V1.ids.list === 'em_low_vacuum' && V1.items[0].checked && em2 && !em2.listIds.includes('em_low_vacuum') && em2.listIds.includes(V2.ids.list) && V2.items.length > 0
          && V2.items.every((i) => !i.checked) && V3.items[0].checked && w3.includes('*CHECKLIST NOT FINISHED*') && V4.ids.list === 'before_start' && V4.items.length > 0,
          `subscriber MFD checklists: a variant switch finds the list again or a real one of the other panel (${V1.ids.list} -> ${V2.ids.list}, ${V2.items.length} items, checked ${V2.items.filter((i) => i.checked).length}), ENT checks there (${V3.items[0] && V3.items[0].checked}), RETURN back to ${V4.ids.list}`);
        if (v0 !== '2017-2022') await go(v0);
      }
      await closeAll(pp);
      await m.f(() => { window.__flight.press('mfd_softkey_10'); for (const id of ['avn_bus1', 'avn_bus2', 'master_alt', 'master_bat']) window.__flight.set(id, 'OFF'); });
    }
    ok(!pp._errs.length, `subscriber modes: no console or page error ${pp._errs.slice(0, 3).join(' | ')}`);
    await pp.context().close();
  }

  // ---- the bar's «قائمة الفحص» from the first place (on the runway, the engine running), at the app's frame on a phone (the review of the
  // one cockpit: eyes2, eyes6, eyes7, core7)
  if (!ONLY || ONLY === 'modes') {
    const o = { w: 390, h: 652, touch: true }, pc = await open({ ...o, paid: true });
    await go(pc, { view: 'explore' }); await pc.waitForFunction('window.__flight.state().mode.texts === "ready"', null, { timeout: 20000 });
    const look = () => pc.evaluate(() => { const F = window.__flight, q = (s) => document.querySelector(s), box = (s) => { const e = q(s); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; };
      const P = box('.fl-panel'), n = box('.fl-modebox [data-ck-next]'), s = box('.fl-ckstep'), b = box('.fl-ckbar'), k = F.state().mode.check;
      return { i: k && k.i, done: k && k.done.length, run: F.sys.out.eng.running, warm: !!box('[data-ck-warm]'), next: !!n && n.top >= P.top && n.bottom <= Math.min(P.bottom, innerHeight), words: !!s && s.bottom <= b.top + 4,
        tabs: [...document.querySelectorAll('.fl-mtabs [role=tab]')].filter((t) => t.getClientRects().length).map((t) => t.textContent.trim()), bar: [...document.querySelectorAll('.fl-views [data-view]')].map((t) => t.textContent.trim()) }; });
    for (const view of ['explore', 'fly']) {
      if (view === 'fly') await go(pc, { view });
      await reveal(pc, '.fl-modebox');
      const x = await look();
      ok(x.tabs.length >= 4 && x.tabs[0] === 'شرح الأجهزة' && !x.tabs.some((t) => x.bar.includes(t)), `the drawer's tabs in ${view} repeat no word of the bar ${JSON.stringify(x.tabs)}`);
    }
    const sw0 = await pc.evaluate(() => JSON.stringify(window.__flight.sys.sw));
    await pc.click('.fl-views [data-view="check"]'); await pc.waitForFunction('window.__ck.state().view === "check"', null, { timeout: 20000 }); await pc.waitForTimeout(400);
    const a = await look(), sw1 = await pc.evaluate(() => JSON.stringify(window.__flight.sys.sw));
    ok(a.run && a.warm && sw0 === sw1 && a.i === 0, `checklist over a running engine: one line says so, the aircraft stays as it is ${JSON.stringify(a)}`);
    ok(a.next && a.words, 'checklist on a phone: «التالي» is in sight as the list opens, and covers no word of the step');
    await pc.click('[data-ck-next]'); await pc.click('[data-ck-next]'); await pc.click('[data-ck-cold]');
    await pc.waitForFunction('!window.__flight.sys.out.eng.running', null, { timeout: 30000 }); await pc.waitForTimeout(300);
    const b = await look();
    ok(!b.run && !b.warm && b.i === 0 && b.done === 0 && b.next && b.words, `«ابدأ التشغيل من الصفر»: a cold aircraft, the list at step 1 ${JSON.stringify(b)}`);
    for (let i = 0; i < 2; i++) { await pc.click('.fl-modebox [data-ck-tick]'); await pc.click('.fl-modebox [data-ck-next]'); }
    const c = await look(); await go(pc, { view: 'check', start: 'ramp_cold' }); await pc.waitForTimeout(300); const d = await look();
    ok(c.i === 2 && c.done === 2 && d.i === 0 && d.done === 0, `the same start chosen again: the list begins again at step 1 with no ticks (${JSON.stringify([c.i, c.done])} -> ${JSON.stringify([d.i, d.done])})`);
    ok(!pc._errs.length, `checklist from the runway: no console or page error ${pc._errs.slice(0, 3).join(' | ')}`);
    await pc.context().close();
  }

  // ---- the five modes on the new data (step B6, decision ق72), both variants, a subscriber. The checklist stub carries the real
  // steps' hotspot ids, read here from content/c172/cockpit-modes.json (ids and panels only: its texts stay placeholders)
  if (!ONLY || ONLY === 'modes') {
    const o = DESK, MD = await import(pathToFileURL(path.join(ROOT, 'site/v2/flight/modes.js')).href);
    const HSL = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/c172/cockpit.json'), 'utf8')).hotspots;
    const PAIDT = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/c172/cockpit-modes.json'), 'utf8'));
    const realSteps = PAIDT.checklist.map((x, i) => ({ panels: x.panels, hotspots: x.hotspots, phase_ar: 'مرحلة تجريبية', step_ar: `خطوة تجريبية ${i + 1}`, step_en: `Placeholder step ${i + 1}` }));
    const nxi = MD.stepsFor({ checklist: realSteps }, 'nxi');
    const pm = await open({ ...o, paid: true, modes: { ...MODES_STUB, checklist: realSteps } });
    await enter(pm);
    await pm.waitForFunction('window.__flight.state().mode.texts === "ready"', null, { timeout: 10000 });
    const tab = async (m) => { await mode(pm, m); await pm.waitForTimeout(120); };
    const M = () => pm.evaluate(() => window.__flight.state().mode);
    const hashOf = (n) => pm.evaluate((n) => { const c = window.__flight.displays[n], d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 3) h = (Math.imul(h, 31) + d[i]) >>> 0; return h; }, n);
    const textOf = (sel) => pm.evaluate((sel) => (document.querySelector(sel) || {}).textContent || '', sel);
    for (const v of ['2023+', '2017-2022']) {
      await tab('explore'); await closeAll(pm);
      if ((await st(pm)).variant !== v) { await pm.evaluate((v) => window.__flight.variant(v), v); await pm.waitForFunction((v) => window.__flight.state().variant === v && window.__flight.ready, v, { timeout: 60000 }); }
      const rows = ROWS.filter((c) => !c.variant || c.variant === v), frames = MD.frameSets(rows), RB = new Map(rows.map((c) => [c.id, c]));
      await running(pm);

      // quiz: every hotspot of the pool has a right answer with a hit button at some view
      const reach = new Set();
      for (const w of await views(pm)) { await view(pm, w); for (const i of await pm.evaluate(() => window.__flight.hits().flatMap((h) => h.ids))) reach.add(i); }
      const pool = MD.quizPool(ROWS, HSL, v), noTap = pool.filter((h) => !rows.some((c) => MD.quizOk(h, c.id, RB, frames) && reach.has(c.id)));
      ok(pool.length >= 50 && !noTap.length, `${v} quiz: each of the ${pool.length} hotspots of the pool has a right answer with a hit button in the 3D cockpit ${noTap.join(' ')}`);
      // a sheet left open in explore (here the breakers' tiles) closes when the quiz starts: answers come from the cockpit only
      let tiles = 0;
      for (const w of (await views(pm)).filter((w) => w.preset === 'breakers' || w.preset === 'eye')) {
        await view(pm, w);
        const cb = (h) => h.ids.filter((id) => /^cb_/.test(id)).length, g = (await pm.evaluate(() => window.__flight.hits())).filter((h) => h.kind !== 'one' && cb(h) >= 4).sort((x, y) => cb(y) - cb(x))[0];
        if (!g) continue;
        await tap(pm, o, { x: g.left + g.width / 2, y: g.top + g.height / 2 }); await pm.waitForTimeout(150);
        tiles = await pm.locator('.fl-sheet .fl-tile').count();
        break;
      }
      await tab('quiz');
      const s0 = await st(pm);
      ok(tiles >= 4 && !s0.sheet && !s0.card, `${v} quiz: the breakers' tiles open in explore (${tiles}) close when the quiz starts (sheet ${JSON.stringify(s0.sheet)})`);
      // ten answers by real taps: the element's own hit button, or a group button and the quiz's chooser (it replaces the tiles)
      const q0 = (await M()).quiz, paths = [], wrong = [];
      for (let i = 0; i < q0.ids.length; i++) {
        const need = q0.ids[i], els = rows.filter((c) => MD.quizOk(need, c.id, RB, frames) && Array.isArray(c.at));
        let done = false;
        for (const el of els.sort((a, b) => (a.hotspot === need ? 0 : 1) - (b.hotspot === need ? 0 : 1))) {
          const t = await findTarget(pm, el);
          if (!t) continue;
          await tap(pm, o, t);
          let how = t.kind;
          if (t.kind !== 'one') {
            const picks = await pm.locator('.fl-sheet .fl-pick').count(), tl = await pm.locator('.fl-sheet .fl-tile').count();
            const loc = pm.locator(`.fl-sheet .fl-sec[data-id="${el.id}"] .fl-pick`);
            if (!picks || tl || !(await loc.count())) { wrong.push(`${need}: ${el.id} group ${t.kind} gave ${picks} picks, ${tl} tiles`); await closeAll(pm); continue; }
            await loc.first().scrollIntoViewIfNeeded(); await loc.first().click(); how = `${t.kind}+chooser(${picks})`;
          }
          await pm.waitForFunction((n) => { const q = window.__flight.state().mode.quiz; return q && q.i >= n; }, i + 1, { timeout: 3000 }).catch(() => {});
          paths.push(`${need}:${el.id}:${how}`);
          done = true;
          break;
        }
        if (!done) wrong.push(`${need}: no element reached`);
        // the next question comes after the feedback (0.7 s right, 1.8 s wrong)
        await pm.waitForFunction((n) => { const q = window.__flight.state().mode.quiz; const fb = document.querySelector('.fl-modebox [data-qz-fb]'); return q && q.i === n && (n >= q.ids.length || (fb && !fb.textContent)); }, i + 1, { timeout: 4000 }).catch(() => {});
      }
      // the score shows after the last answer's feedback
      await pm.waitForFunction(() => /النتيجة/.test((document.querySelector('.fl-modebox h3') || {}).textContent || ''), null, { timeout: 4000 }).catch(() => {});
      const q1 = (await M()).quiz, badge = await pm.evaluate(() => { try { return JSON.parse(localStorage.getItem('birjis-v2-progress') || 'null')?.badges || []; } catch { return []; } });
      ok(q1 && q1.score === q0.ids.length && !wrong.length && /النتيجة/.test(await textOf('.fl-modebox h3')) && badge.includes('cockpit_master'),
        `${v} quiz: ten answers by real taps, all right (${q1 && q1.score}/${q0.ids.length}), the badge saved; paths ${paths.join(', ')} ${wrong.join('; ')}`);
      // a group button in the quiz always gives the chooser (one button per element), never tiles; a pick answers
      {
        await pm.click('.fl-modebox [data-qz-again]'); await pm.waitForTimeout(100);
        let r = null;
        for (const w of (await views(pm)).filter((w) => w.preset === 'switches' || w.preset === 'breakers' || w.preset === 'eye')) {
          await view(pm, w);
          const g = (await pm.evaluate(() => window.__flight.hits())).find((h) => h.kind !== 'one' && h.ids.length >= 4);
          if (!g) continue;
          await tap(pm, o, { x: g.left + g.width / 2, y: g.top + g.height / 2 }); await pm.waitForTimeout(150);
          r = { ids: g.ids.length, picks: await pm.locator('.fl-sheet .fl-pick').count(), tiles: await pm.locator('.fl-sheet .fl-tile').count() };
          await pm.locator('.fl-sheet .fl-pick').first().click(); await pm.waitForTimeout(120);
          r.i = (await M()).quiz.i; r.sheet = (await st(pm)).sheet;
          break;
        }
        ok(r && r.picks === r.ids && !r.tiles && r.i === 1 && !r.sheet, `${v} quiz: a group button of ${r && r.ids} elements opens the chooser (${r && r.picks} picks, ${r && r.tiles} tiles), a pick answers and closes it ${JSON.stringify(r)}`);
      }

      // checklist: the real steps; each step's elements are in the 3D cockpit and lit, whole in the stage after the camera's move (review
      // eyes9), and a step ticks at the position it asks for and at no other (eyes1; every position: tests/sim/modes.test.mjs). After a
      // variant switch the list starts again (a tick made on the other panel is not one on this panel, ق72)
      await tab('check');
      { const c = (await M()).check; if (c.i !== 0 || c.done.length) ok(false, `${v} checklist: starts at step 1 with nothing done (${c.i + 1}, ${JSON.stringify(c.done)})`); }
      const bad = [], hows = {}, last = async () => (await M()).check;
      const put = (id, val) => pm.evaluate(([id, val]) => { window.__flight.set(id, val); }, [id, val]).then(() => pm.waitForTimeout(80));
      for (let i = 0; i < nxi.length; i++) {
        const c0 = await last(), W = MD.CHECK_WANTS[i], hs = nxi[i].hs, want = hs ? rows.filter((c) => c.hotspot === hs && (!W.ids || W.ids.includes(c.id))).map((c) => c.id) : [], n = `step ${i + 1} ${hs}`;
        if (c0.i !== i) { bad.push(`step ${i + 1}: at ${c0.i + 1}`); break; }
        // in the 3D cockpit: a part of its own, or for a display drawn on a screen (the engine strip of the MFD) its frame there
        const lit = (await st(pm)).highlights.step, parts = (await pm.evaluate((ids) => ids.filter((id) => !(window.__flight.cockpit.parts(id) || []).length), c0.ids)).filter((id) => RB.get(id).type !== 'display');
        if (!same([...c0.ids].sort(), [...want].sort()) || !same([...lit].sort(), [...want].sort()) || parts.length) bad.push(`${n}: ids ${JSON.stringify(c0.ids)} lit ${JSON.stringify(lit)} no 3D ${parts}`);
        const cut = await pm.evaluate((ids) => { const S = document.querySelector('.fl-stage').getBoundingClientRect(); return ids.filter((id) => { const r = window.__flight.rects().find((q) => q.id === id); return !r || !r.visible || r.x < 0 || r.y < 0 || r.x + r.w > S.width || r.y + r.h > S.height || r.w < 24 || r.h < 24; }); }, c0.ids);
        if (cut.length) bad.push(`${n}: ${cut} not whole in the stage, or too small`);
        if (!!W.want !== (c0.how !== 'hand')) bad.push(`${n}: ${c0.how}`);
        if (W.want) {
          // one of its elements away from the position it asks for: no tick; back to it: the tick
          const q = (W.want.all || [W.want]).find((x) => x.sw), c = q.sw === 'cb.*' ? RB.get(c0.ids[0]) : rows.find((r) => r.state_key === q.sw);
          const rest = async () => { for (const x of W.want.all || [W.want]) if (x.sw && x.sw !== q.sw) await put(rows.find((r) => r.state_key === x.sw).id, x.is); };
          await rest();
          const right = 'max' in q ? 0 : typeof q.is === 'string' && q.is.startsWith('v:') ? c.positions[0] : q.is;
          await put(c.id, c.id === 'ignition' ? 'R' : Array.isArray(c.positions) ? c.positions.find((x) => x !== right && !(c.momentary_to && x in c.momentary_to)) : 1);   // R: the engine goes on
          const c1 = await last(); if (c1.how !== 'wait' || c1.done.includes(i)) bad.push(`${n}: ${c.id} away from ${right} ticked it or did not open it (${c1.how})`);
          await put(c.id, right); await rest();   // BAT off had taken ALT off with it
          const c2 = await last(); if (c2.how !== 'done' || !c2.done.includes(i)) bad.push(`${n}: ${c.id} at ${right} did not tick it (${c2.how})`);
        } else await pm.click('.fl-modebox [data-ck-tick]');
        const okLit = (await st(pm)).highlights.ok; if (!same([...okLit].sort(), [...want].sort())) bad.push(`${n}: ok lit ${JSON.stringify(okLit)}`);
        hows[c0.how] = (hows[c0.how] || 0) + 1;
        if (nxi[i + 1]?.hs === 'ignition_switch') await running(pm);   // the mixture step stopped the engine: the key's step wants it to run
        await pm.click('.fl-modebox [data-ck-next]'); await pm.waitForTimeout(80);
      }
      const end = await last();
      ok(!bad.length && end.done.length === nxi.length, `${v} checklist: the ${nxi.length} steps of the real list; each one's elements exist in the 3D cockpit, light up and stand whole in the stage; ${MD.CHECK_WANTS.filter((x) => x.want).length} tick at the wanted position only ${JSON.stringify(hows)} ${bad.join('; ')}`);

      // simple simulation: the sliders drive the view handed to the displays, and the PFD, the MFD and the standby are redrawn
      await closeAll(pm); await running(pm); await tab('sim');
      const sbName = v === '2023+' ? 'gi275' : 'standby';
      const h0 = { pfd: await hashOf('pfd'), mfd: await hashOf('mfd'), sb: await hashOf(sbName) };
      // other values on each variant: the sliders keep their place across a variant switch, and a slider set to where it is draws nothing new
      const SL = v === '2023+' ? { vs: 0, ias: 123, alt: 5550, pitch: 7, roll: -18, rpm: 2410 } : { vs: 0, ias: 104, alt: 4250, pitch: -4, roll: 15, rpm: 2350 };
      await pm.evaluate((SL) => { for (const [k, x] of Object.entries(SL)) { const r = document.querySelector(`.fl-modebox input[data-k="${k}"]`); r.value = String(x); r.dispatchEvent(new Event('input', { bubbles: true })); } }, SL);
      await pm.waitForTimeout(600);
      const vw = await pm.evaluate(() => { const x = window.__flight.view(); return { air: x.air, sb: x.sb, rpm: x.eng && x.eng.rpm, src: window.__flight.state().mode.simView.source }; });
      const h1 = { pfd: await hashOf('pfd'), mfd: await hashOf('mfd'), sb: await hashOf(sbName) };
      const near = (a, b, e = 0.5) => Math.abs(a - b) <= e;
      ok(vw.src === 'sim' && near(vw.air.ias_kt, SL.ias) && near(vw.air.alt_ft, SL.alt, 50) && vw.air.pitch_deg === SL.pitch && vw.air.roll_deg === SL.roll && vw.rpm === SL.rpm && near(vw.sb.ias_kt, SL.ias) && near(vw.sb.alt_ft, SL.alt, 50) && vw.sb.roll_deg === SL.roll
        && h1.pfd !== h0.pfd && h1.mfd !== h0.mfd && h1.sb !== h0.sb && !(await textOf('.fl-modebox [data-sim-hint]')),
        `${v} simulation: the sliders reach the view of the displays (IAS ${vw.air.ias_kt}, ALT ${vw.air.alt_ft}, pitch ${vw.air.pitch_deg}, roll ${vw.air.roll_deg}, rpm ${vw.rpm}; standby ${JSON.stringify(vw.sb)}), PFD ${h0.pfd !== h1.pfd}, MFD ${h0.mfd !== h1.mfd}, ${sbName} ${h0.sb !== h1.sb} redrawn, no hint while powered`);
      {
        await coldState(pm); await pm.waitForTimeout(400);
        const cold = await pm.evaluate(() => window.__flight.sys.out.pwr.pfd || window.__flight.sys.out.pwr.mfd);
        const ht = await textOf('.fl-modebox [data-sim-hint]');
        ok(!cold && /الكهرباء مقطوعة عن الشاشتين/.test(ht) && /الاحتياطي/.test(ht) === (v === '2017-2022') && /GYRO/.test(ht) === (v === '2017-2022'), `${v} simulation: both screens dark, the hint says so, and the standby attitude indicator has no vacuum with the engine stopped («${ht}»)`);
        await running(pm);
      }

      // failures: DISPLAY BACKUP is the real reversion, the vacuum only in 2017-2022, the alternate static moves the airspeed; hints
      await tab('fail');
      const fs0 = await pm.evaluate(() => [...document.querySelectorAll('.fl-modebox [data-f]')].map((b) => b.dataset.f));
      const mfd0 = await hashOf('mfd');
      await pm.click('.fl-modebox [data-f="backup"]'); await pm.waitForTimeout(400);
      const bk = await pm.evaluate(() => { const F = window.__flight, x = F.view(); return { rev: F.sys.out.disp.reversion, pfd: F.sys.out.av.pfd.shows, mfd: F.sys.out.av.mfd.shows, viewRev: !!x.reversion, sw: F.sys.sw['disp.backup'] }; });
      const mfd1 = await hashOf('mfd');
      ok(same(fs0, MD.failList(v)) && bk.rev && bk.pfd === 'pfd_eis' && bk.mfd === 'pfd_eis' && bk.viewRev && bk.sw === 'ON' && mfd1 !== mfd0,
        `${v} failures: the buttons ${JSON.stringify(fs0)}; DISPLAY BACKUP -> reversion, both screens the PFD with the engine strip ${JSON.stringify(bk)}, the MFD redrawn ${mfd0 !== mfd1}`);
      await pm.click('.fl-modebox [data-f="backup"]'); await pm.waitForTimeout(150);
      {
        const ias = await pm.evaluate(() => window.__flight.state().mode.simView.air.ias_kt);
        await pm.click('.fl-modebox [data-f="alt_static"]'); await pm.waitForTimeout(150);
        const a = await pm.evaluate(() => ({ sw: window.__flight.sys.sw['air.alt_static'], sv: window.__flight.state().mode.simView, shown: window.__flight.view().air.ias_kt }));
        ok(a.sw === 'ON' && a.sv.altStaticApplied && Math.abs(a.sv.air.ias_kt - ias) > 0.1 && Math.abs(a.shown - a.sv.air.ias_kt) < 1e-9, `${v} failures: ALT STATIC AIR on, the airspeed shown moves with the alternate source (${ias} -> ${a.sv.air.ias_kt.toFixed(2)} kt)`);
        await pm.click('.fl-modebox [data-f="alt_static"]'); await pm.waitForTimeout(100);
      }
      // the hints: DISPLAY BACKUP without power; the vacuum with the engine stopped (2017-2022), and its effect with it running
      {
        await coldState(pm);
        await pm.click('.fl-modebox [data-f="backup"]'); await pm.waitForTimeout(300);
        const h1 = await textOf('.fl-modebox [data-fail-hint]');
        await pm.click('.fl-modebox [data-f="backup"]'); await pm.waitForTimeout(100);
        let vac = 'no vacuum button';
        if (v === '2017-2022') {
          await pm.click('.fl-modebox [data-f="vac"]'); await pm.waitForTimeout(300);
          const hStop = await textOf('.fl-modebox [data-fail-hint]');
          await pm.click('.fl-modebox [data-f="vac"]'); await pm.waitForTimeout(100);   // off, then on again with the engine running
          await running(pm); await pm.click('.fl-modebox [data-f="vac"]'); await pm.waitForTimeout(2500);
          const r = await pm.evaluate(() => ({ vac: window.__flight.sys.out.vac_inhg, flag: !!window.__flight.view().sb.aiFlag, annun: window.__flight.sys.out.annun.includes('LOW VACUUM') }));
          const hRun = await textOf('.fl-modebox [data-fail-hint]');
          vac = /المحرك متوقف/.test(hStop) && !hRun && r.flag && r.annun ? '' : `vacuum: stopped «${hStop}», running «${hRun}» ${JSON.stringify(r)}`;
          await pm.click('.fl-modebox [data-f="vac"]'); await pm.waitForTimeout(100);
        } else vac = (await pm.locator('.fl-modebox [data-f="vac"]').count()) ? 'a vacuum button on 2023+' : '';
        ok(/BAT/.test(h1) && !vac, `${v} failures: the hints (DISPLAY BACKUP without power «${h1}»)${vac ? ' ' + vac : ', the vacuum failure stops the standby gyro'}`);
        await running(pm);
      }
    }
    ok(!pm._errs.length, `modes on the new data: no console or page error ${pm._errs.slice(0, 3).join(' | ')}`);
    await pm.context().close();
  }

  // ---- motion on (390x844 and 1280x800, no reduced motion): the sheet slides up for 0.24 s. A toast already showing when a sheet
  // opens, and one that comes while it is open, sit above the sheet (its layout top), during the slide and after it. The review of
  // B5: the toast was placed from the sliding sheet's top (still below the screen), so with motion on it stayed over the sheet.
  for (const o of ONLY ? [] : [SIZES_ALL[1], DESK]) {
    const tag = `${o.w}x${o.h}`, pm = await open({ ...o, paid: false, motion: true });
    await enter(pm); await pm.waitForTimeout(300);
    const motionOn = await pm.evaluate(() => matchMedia('(prefers-reduced-motion: no-preference)').matches);
    // a button that opens a sheet: a group's, else a knob's or a lever's own one, at the first view that has one with a free centre
    const sheetKinds = ROWS.filter((c) => ['encoder', 'slider', 'detents', 'pad'].includes(kindOf(c))).map((c) => c.id);
    let at = null;
    for (const v of await views(pm)) {
      await view(pm, v);
      at = await pm.evaluate((ok) => {
        window.__flight.hits();
        const free = (el) => { const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return document.elementFromPoint(x, y) === el ? { x, y } : null; };
        for (const el of document.querySelectorAll('.fl-hit[data-kind="group"]')) { const p = free(el); if (p) return p; }
        for (const el of document.querySelectorAll('.fl-hit[data-kind="one"]')) { if (!ok.includes(el.dataset.ids)) continue; const p = free(el); if (p) return p; }
        return null;
      }, sheetKinds);
      if (at) break;
    }
    const geo = () => pm.evaluate(() => {
      const t = document.querySelector('.fl-toast'), s = document.querySelector('.fl-sheet'), tr = t.getBoundingClientRect(), sr = s.getBoundingClientRect();
      const top = s.hidden ? null : innerHeight - s.offsetHeight;   // the open sheet's top when it has slid up
      return { on: t.hasAttribute('data-on'), text: t.textContent, beside: !s.hidden && (tr.left >= sr.right - 1 || tr.right <= sr.left + 1), bottom: Math.round(tr.bottom), top: top == null ? null : Math.round(top), shown: s.hidden ? null : Math.round(s.getBoundingClientRect().top), anim: s.getAnimations().length };
    });
    const above = (g) => g.on && g.top != null && (g.bottom <= g.top + 1 || g.beside);   // on a wide screen the sheet is at the side: the toast beside it
    const res = {};
    if (at) {
      await pm.evaluate(() => window.__flight.set('master_bat', 'ON')); await pm.waitForTimeout(300);   // its news: a toast
      const g0 = await geo();
      if (o.touch) await pm.touchscreen.tap(at.x, at.y); else await pm.mouse.click(at.x, at.y);
      const g1 = await geo(); await pm.waitForTimeout(600); const g2 = await geo();
      res.first = { g0, g1, g2, ok: g0.on && above(g1) && above(g2) };
      await pm.screenshot({ path: path.join(SHOTS, `${tag}-motion-toast.png`) });
      await pm.evaluate(() => { window.__flight.set('stby_batt', 'ARM'); window.__flight.set('master_bat', 'OFF'); }); await pm.waitForTimeout(400);
      const g3 = await geo();   // a new toast while it is open (the standby battery takes the essential bus)
      res.then = { g3, ok: above(g3) && g3.text !== g0.text };
      await closeAll(pm);
      await pm.evaluate(() => window.__flight.set('stby_batt', 'OFF'));
    }
    ok(motionOn && at && res.first.ok && res.then.ok, `${tag} motion on: a toast showing when a sheet slides up, and one that comes while it is open, sit above the sheet or beside it ${JSON.stringify({ motionOn, at, ...res })}`);
    ok(!pm._errs.length, `${tag} motion on: no console or page error ${pm._errs.slice(0, 3).join(' | ')}`);
    await pm.context().close();
  }

  // ---- page details (1280x800, a visitor): the honest start card, the altimeters at the field elevation, the airspeed at a stop,
  // the toasts (Latin names in <bdi>, LOW VACUUM not told on the ramp with the engine stopped), the GYRO flag of the vacuum standby AI
  if (!ONLY) {
    const o = DESK;
    const pd = await open({ ...o, paid: false });
    const card = await pd.evaluate(() => (document.querySelector('[data-enter] p') || {}).textContent || '');
    ok(/صفحات الشاشة متعددة الوظائف تعمل/.test(card) && !/قيد البناء/.test(card) && !/كل مفتاح/.test(card), `start card: says what works, the MFD pages included, and does not claim every key yet («${card}»)`);
    await enter(pd);
    const elev = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/world.json'), 'utf8')).airports[0].elev_ft;
    const alt = await pd.evaluate(() => { const v = window.__flight.view(), e = window.__flight.env, s = window.__sim.state(); return { env: e.alt_ft, oat: e.oat_c, rho: e.rho, pfd: v.air.alt_ft, sb: v.sb.alt_ft, baro: v.nav.baro_inhg, sbBaro: window.__flight.state().variant === '2023+' ? v.nav.gi275_baro_inhg : v.nav.sb_baro_inhg, ias: v.air.ias_kt, sbIas: v.sb.ias_kt, msl: s.msl_ft, agl: s.agl_ft }; });
    // the live aircraft (F14, decision ق117): the altimeters read the height of its static source (the air data at the CG), which
    // stands on its wheels a few feet above the ramp, not the field elevation itself as the parked env of the systems alone gave;
    // a standard day: QNH 29.92 (the standard setting) puts the pressure altitude 1.2 ft above that height (29.92 vs 29.92126 inHg)
    ok(Math.abs(alt.agl) < 0.05 && alt.msl - elev > 2 && alt.msl - elev < 6 && Math.abs(alt.pfd - alt.msl) < 0.5 && Math.abs(alt.sb - alt.msl) < 0.5 && Math.abs(alt.env - alt.msl - 1.2) < 0.3 && alt.oat < 15 && alt.rho < 1.225,
      `ramp: the altimeters (PFD ${alt.pfd.toFixed(1)}, standby ${alt.sb.toFixed(1)} ft at ${alt.baro}/${alt.sbBaro} inHg) read the height of the static source, ${alt.msl.toFixed(1)} ft: the field elevation ${elev} ft of data/world.json + the CG standing on its wheels; pressure altitude ${alt.env.toFixed(1)} ft, ISA there (${alt.oat.toFixed(2)} °C, ${alt.rho.toFixed(4)} kg/m3)`);
    ok(alt.ias === 0 && alt.sbIas === 0, `ramp: the airspeed reads 0 at a stop, not the calibration table's low-speed offset (PFD ${alt.ias}, standby ${alt.sbIas})`);
    // a MutationObserver keeps every toast shown: its text and its <bdi> parts
    await pd.evaluate(() => { window.__toasts = []; const t = document.querySelector('.fl-toast'); new MutationObserver(() => { if (t.textContent) window.__toasts.push({ text: t.textContent, bdi: [...t.querySelectorAll('bdi')].map((b) => ({ t: b.textContent, dir: b.dir })), html: t.innerHTML }); }).observe(t, { childList: true, subtree: true, characterData: true }); });
    await pd.evaluate(() => { window.__flight.set('master_bat', 'ON'); }); await pd.waitForTimeout(300);
    await pd.evaluate(() => { window.__flight.set('stby_batt', 'ARM'); }); await pd.waitForTimeout(300);
    await pd.evaluate(() => { window.__flight.set('master_bat', 'OFF'); }); await pd.waitForTimeout(400);
    const t1 = await pd.evaluate(() => window.__toasts.slice());
    const last = t1[t1.length - 1] || { text: '', bdi: [] }, names = last.bdi.map((b) => b.t);
    ok(/تنبيه/.test(last.text) && names.includes('LOW VOLTS') && names.includes('STBY BAT') && last.bdi.every((b) => b.dir === 'ltr') && /تغذّي/.test(last.text),
      `toast: the standby battery's news and the annunciations in one toast, each Latin name in its own <bdi dir="ltr"> («${last.text}», ${JSON.stringify(last.bdi)})`);
    await pd.evaluate(() => { window.__flight.set('stby_batt', 'OFF'); }); await pd.waitForTimeout(300);
    // ---- review of B1+B2, seen in the page (2023+): the breakers reach the lights, the ELT lamp, the engine strip and the PFD's
    // air data and attitude; the GI 275 knob push opens its menu. Red pixels are counted on the display canvases themselves.
    {
      const f = (fn, a) => pd.evaluate(fn, a);
      const red = (n, x0, y0, x1, y1) => f(([n, x0, y0, x1, y1]) => { const d = window.__flight.displays[n].getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 230 && d[i + 1] < 90 && d[i + 2] < 90) k++; return k; }, [n, x0, y0, x1, y1]);
      const set = async (pairs, ms = 500) => { await f((p) => { for (const [id, v] of p) window.__flight.set(id, v); }, pairs); await simWait(pd, ms); };
      const shot = (n, file) => f((n) => window.__flight.displays[n].toDataURL('image/png'), n).then((u) => fs.writeFileSync(path.join(SHOTS, file), Buffer.from(u.split(',')[1], 'base64')));
      await set([['master_bat', 'ON'], ['avn_bus1', 'ON'], ['avn_bus2', 'ON'], ['dim_flood', 0.8], ['dim_panel', 0.7], ['dim_pedestal', 0.6]], 900);
      await booted(pd); await simWait(pd, 300);
      // lights: STDBY IND on ESS (stby_ind_lts), the panel and pedestal dimmers on PANEL LTS (lights.js, ق34)
      const l0 = await f(() => window.__flight.cockpit.lightLevels());
      await set([['cb_ess_stby_ind_lts', 'OUT'], ['cb_bus2_panel_lts', 'OUT']]);
      const l1 = await f(() => window.__flight.cockpit.lightLevels());
      ok(l0.stby > 0.7 && l0.panel > 0.6 && l0.ped > 0.5 && l0.lights.stby > 0 && l1.stby === 0 && l1.panel === 0 && l1.ped === 0 && l1.lights.stby === 0,
        `lights follow their breakers: STDBY IND ${l0.stby}→${l1.stby} (its light ${l0.lights.stby.toFixed(2)}→${l1.lights.stby}), panel ${l0.panel}→${l1.panel}, pedestal ${l0.ped}→${l1.ped}`);
      await set([['cb_ess_stby_ind_lts', 'IN'], ['cb_bus2_panel_lts', 'IN']], 300);
      // the ELT annunciator: lit while ON, dark at AUTO and dark without its WARN breaker (ق35)
      const eltLamp = () => f(() => { const p = (window.__flight.cockpit.parts('elt') || []).find((x) => x.kind === 'lamp' && x.role === 'elt'); return { sim: !!window.__flight.sys.out.lamps.elt, c: p && p.colour }; });
      const e0 = await eltLamp(); await set([['elt', 'ON']]); const e1 = await eltLamp();
      await set([['cb_xfeed_warn', 'OUT']]); const e2 = await eltLamp(); await set([['cb_xfeed_warn', 'IN'], ['elt', 'AUTO']]); const e3 = await eltLamp();
      ok(!e0.sim && e1.sim && !e2.sim && !e3.sim && [e0, e1, e2, e3].every((e) => Array.isArray(e.c)) && e1.c[0] > 0.5 && e0.c[0] < 0.2 && e2.c[0] < 0.2 && e3.c[0] < 0.2,
        `ELT lamp: AUTO dark, ON lit, ON without WARN dark, AUTO again dark (${JSON.stringify([e0, e1, e2, e3])})`);
      // NAV 1 ENG twins out: no engine data, a red X over every gauge of the MFD's engine strip (x < 235)
      const x0 = await red('mfd', 0, 58, 235, 736);
      await set([['cb_ess_nav1_eng', 'OUT'], ['cb_avn1_nav1_eng', 'OUT']], 900);
      const x1 = await red('mfd', 0, 58, 235, 736), ev = await f(() => window.__flight.sys.out.eis);
      await shot('mfd', 'review-mfd-eis-redx.png');
      ok(ev.valid === false && x1 > x0 + 1500, `both NAV 1 ENG out: out.eis.valid ${ev.valid}, the engine strip gets red X's (red px ${x0} → ${x1})`);
      await set([['cb_ess_nav1_eng', 'IN'], ['cb_avn1_nav1_eng', 'IN']], 300);
      // both ADC/AHRS out: red X over the PFD's airspeed, altitude, attitude and HSI (IM 3-19, 3-20)
      const p0 = await red('pfd', 0, 58, 1024, 736);
      await set([['cb_ess_adc_ahrs', 'OUT'], ['cb_avn1_adc_ahrs', 'OUT']], 900);
      const p1 = await red('pfd', 0, 58, 1024, 736), asiX = await red('pfd', 156, 120, 246, 480), hsiX = await red('pfd', 392, 494, 632, 734);
      await shot('pfd', 'review-pfd-adc-ahrs-redx.png');
      ok(p1 > p0 + 3000 && asiX > 300 && hsiX > 300, `both ADC/AHRS out: the PFD shows red X's (red px ${p0} → ${p1}; airspeed ${asiX}, HSI ${hsiX})`);
      await set([['cb_ess_adc_ahrs', 'IN'], ['cb_avn1_adc_ahrs', 'IN']], 600);
      const p2 = await red('pfd', 0, 58, 1024, 736);
      ok(p2 < p0 + 200, `ADC/AHRS back: the red X's go (red px ${p2})`);
      // the GI 275 knob push: its menu, then BARO UNITS switches to hPa and closes it (ق36)
      const g0 = await f(() => ({ v: window.__flight.view().nav.gi275, u: window.__flight.displays.gi275.toDataURL() }));
      await f(() => window.__flight.press('gi275_knob')); await pd.waitForTimeout(500);
      const g1 = await f(() => ({ v: window.__flight.view().nav.gi275, u: window.__flight.displays.gi275.toDataURL() }));
      await shot('gi275', 'review-gi275-menu.png');
      await f(() => window.__flight.press('gi275_knob')); await pd.waitForTimeout(400);
      const g2 = await f(() => window.__flight.view().nav.gi275);
      ok(g0.v && !g0.v.menu && g1.v.menu && g1.v.menu.items[0] === 'BARO UNITS' && g1.u !== g0.u && !g2.menu && g2.unit === 'HPA',
        `GI 275 knob push: the menu opens (drawn: ${g1.u !== g0.u}), a second push picks BARO UNITS → ${g2.unit} and closes it`);
      await f(() => { window.__flight.press('gi275_knob'); window.__flight.press('gi275_knob'); }); await pd.waitForTimeout(200);
      await set([['dim_flood', 0], ['dim_panel', 0], ['dim_pedestal', 0], ['avn_bus1', 'OFF'], ['avn_bus2', 'OFF'], ['master_bat', 'OFF']], 300);
      const back = await f(() => window.__flight.view().nav.gi275.unit);
      ok(back === 'IN', `GI 275 back to inches (${back})`);
    }
    // ---- review of B3+B4, seen in the page (2023+): the traffic map's joystick steps its ring pairs and the PFD flight plan's
    // first small-knob click opens an entry, both visible on the display canvases (a hash of the pixels of the area)
    {
      const f = (fn, a) => pd.evaluate(fn, a);
      const hash = (n, x0, y0, x1, y1) => f(([n, x0, y0, x1, y1]) => { const d = window.__flight.displays[n].getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data; let h = 0; for (let i = 0; i < d.length; i++) h = (Math.imul(h, 31) + d[i]) >>> 0; return h; }, [n, x0, y0, x1, y1]);
      const shot = (n, file) => f((n) => window.__flight.displays[n].toDataURL('image/png'), n).then((u) => fs.writeFileSync(path.join(SHOTS, file), Buffer.from(u.split(',')[1], 'base64')));
      const av = () => f(() => window.__flight.sys.out.av);
      await f(() => { for (const id of ['master_bat', 'avn_bus1', 'avn_bus2']) window.__flight.set(id, 'ON'); });
      await pd.waitForFunction(() => { const a = window.__flight.sys.out.av; return a && a.mfd.phase !== 'boot' && a.pfd.phase !== 'boot' && a.mfd.phase !== 'off'; }, null, { timeout: 60000 });
      if ((await av()).mfd.phase === 'powerup') { await f(() => window.__flight.press('mfd_ent')); await simWait(pd, 100); }
      await pd.waitForFunction(() => window.__flight.sys.out.av.mfd.page.id === 'nav_map', null, { timeout: 5000 });
      await f(() => window.__flight.turn('mfd_fms_inner', 1)); await simWait(pd, 500);
      const a0 = await av(), t0 = await hash('mfd', 235, 84, 1024, 736);
      await f(() => window.__flight.turn('mfd_joystick', 1)); await simWait(pd, 500);
      const a1 = await av(), t1 = await hash('mfd', 235, 84, 1024, 736);
      await shot('mfd', 'review-b4-traffic-rings.png');
      ok(a0.mfd.page.id === 'traffic_map' && JSON.stringify(a0.mfd.page.traffic.rings_nm) === '[2,6]' && JSON.stringify(a1.mfd.page.traffic.rings_nm) === '[6,12]' && t1 !== t0 && a1.mfd.map.range_nm === a0.mfd.map.range_nm,
        `traffic map: the joystick steps the rings ${JSON.stringify(a0.mfd.page.traffic.rings_nm)} → ${JSON.stringify(a1.mfd.page.traffic.rings_nm)} and the page is redrawn (${t0} → ${t1}); the navigation map's range stays ${a1.mfd.map.range_nm}`);
      await f(() => { window.__flight.turn('mfd_joystick', -1); window.__flight.turn('mfd_fms_inner', -1); });
      // the PFD flight plan window, empty plan: the first small-knob click (CRG p36)
      await f(() => window.__flight.press('fpl')); await simWait(pd, 500);
      const w0 = (await av()).pfd.window, h0 = await hash('pfd', 770, 512, 1020, 696);
      await f(() => window.__flight.turn('fms_inner', 1)); await simWait(pd, 500);
      const w1 = (await av()).pfd.window, h1 = await hash('pfd', 770, 512, 1020, 696);
      await shot('pfd', 'review-b3-fpl-entry.png');
      ok(w0 && w0.kind === 'fpl' && !w0.legs.length && !w0.ins && w1.ins && w1.ins.stage === 'ident' && h1 !== h0,
        `PFD flight plan, empty plan: the first small-knob click opens a blank entry and the window is redrawn (${h0} → ${h1})`);
      await f(() => { window.__flight.press('clr'); window.__flight.press('fpl'); }); await simWait(pd, 200);
      const w2 = (await av()).pfd.window;
      ok(!w2, `the flight plan window closes (${JSON.stringify(w2 && w2.kind)})`);
      await f(() => { for (const id of ['avn_bus1', 'avn_bus2', 'master_bat']) window.__flight.set(id, 'OFF'); }); await simWait(pd, 300);
    }
    // 2017-2022 on the ramp, the engine stopped: the GYRO flag shows (vacuum 0)
    await pd.selectOption('.fl-panel [data-var]', '2017-2022'); await simWait(pd, 200);
    const fl = await pd.evaluate(() => { const v = window.__flight.view(); return { flag: v.sb.aiFlag, vac: v.vac_inhg, at: window.__flight.P.v('sys.gyro_flag_vac_inhg') }; });
    ok(fl.flag === true && fl.vac < fl.at, `2017-2022 engine stopped: the vacuum standby AI shows its GYRO flag (vacuum ${fl.vac} < ${fl.at} in.hg)`);
    // a running engine (the same sim code in Node, its state restored here), then the mixture to cut-off on the ramp
    const { pathToFileURL } = require('url');
    const { makeParams } = await import(pathToFileURL(path.join(ROOT, 'sim/params.js')).href);
    const { createSystems } = await import(pathToFileURL(path.join(ROOT, 'sim/systems.js')).href);
    const VALUES = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/c172s-training-values.json'), 'utf8'));
    const env = await pd.evaluate(() => window.__flight.env);
    const ns = createSystems(makeParams(VALUES), { controls: CONTROLS, variant: '2017-2022', seed: 1, start: 'running' });
    for (let i = 0; i < 240; i++) ns.step(1 / 120, env);
    ns.set('throttle', 0); for (let i = 0; i < 120 * 4; i++) ns.step(1 / 120, env);
    const run = await pd.evaluate((snap) => { window.__flight.sys.restore(snap); window.__toasts.length = 0; const o = window.__flight.sys.out; return { running: o.eng.running, vac: o.vac_inhg, pfd: o.pwr.pfd, flag: window.__flight.view().sb.aiFlag }; }, ns.serialize());
    ok(run.running && run.pfd && run.vac >= 3.5 && run.flag === false, `2017-2022 engine running at idle: vacuum ${run.vac && run.vac.toFixed(2)} in.hg, no GYRO flag ${JSON.stringify(run)}`);
    await pd.evaluate(() => { window.__flight.set('mixture', 0); });
    // the engine runs down and the oil pressure falls: about 5 s of the aircraft's own time, counted in that time (this page may draw a few times slower than real time)
    const oil = await pd.evaluate(() => new Promise((r) => { const F = window.__flight, t0 = F.view().t, end = performance.now() + 180000; const f = () => { const s = F.view().t - t0, on = F.sys.out.annun.includes('OIL PRESSURE'); return on || s > 15 || performance.now() > end ? r({ on, s: Math.round(s * 10) / 10 }) : requestAnimationFrame(f); }; f(); }));
    ok(oil.on, `ramp shutdown: OIL PRESSURE comes on after ${oil.s} s of the aircraft's time (at most 15)`);
    await simWait(pd, 200);
    const t2 = await pd.evaluate(() => ({ toasts: window.__toasts.map((x) => x.text), annun: window.__flight.view().annun, running: window.__flight.sys.out.eng.running, flag: window.__flight.view().sb.aiFlag }));
    ok(!t2.running && t2.annun.includes('LOW VACUUM') && t2.flag && t2.toasts.some((x) => /OIL PRESSURE/.test(x)) && !t2.toasts.some((x) => /LOW VACUUM/.test(x)),
      `ramp shutdown: LOW VACUUM stays on the PFD and the GYRO flag shows, but no toast tells it (toasts ${JSON.stringify(t2.toasts)}, annunciations ${JSON.stringify(t2.annun)})`);
    ok(!pd._errs.length, `page details: no console or page error ${pd._errs.slice(0, 3).join(' | ')}`);
    await pd.context().close();
  }

  // ---- the picture boards' UI issues (step L1c: what the curators of the owner's picture boards found), a subscriber at 390x844, 844x390
  // and 1280x800: each check below failed before its fix
  for (const o of ONLY === 'modes' ? [] : [SIZES_ALL[1], SIZES_ALL[2], DESK]) {
    const tag = `${o.w}x${o.h} boards`, pu = await open({ ...o, paid: true });
    await enter(pu); await pu.waitForTimeout(300);
    // the card's «تحكّم به بأزرار كبيرة» button is a button of its own: the flight controls' overlay class (.fl-ctl, decision ق126)
    // made it absolute, click-through and borderless
    {
      await pu.evaluate(() => window.__flight.card('stby_batt')); await pu.waitForTimeout(100);
      const b = await pu.evaluate(() => { const e = document.querySelector('.fl-card [data-control]'); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
        return { hit: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === e, pos: cs.position, pe: cs.pointerEvents, border: cs.borderTopWidth, w: Math.round(r.width), h: Math.round(r.height) }; });
      ok(b && b.hit && b.pos === 'static' && b.pe !== 'none' && b.border !== '0px' && b.w >= 44 && b.h >= 44, `${tag}: the card's control button is a real, clickable button ${JSON.stringify(b)}`);
      if (b && b.hit) { await pu.click('.fl-card [data-control]'); await pu.waitForTimeout(100); }
      const sh = (await st(pu)).sheet;
      ok(same(sh, ['stby_batt']), `${tag}: the card's control button opens the element's sheet ${JSON.stringify(sh)}`);
      await closeAll(pu);
    }
    // the panel selector: «2023+» read «+2023» in the right-to-left bar, so the list itself runs left to right (dir="ltr") and its
    // options hold the plain value; the values the page and the tests use stay «2023+» and «2017-2022»
    {
      const v = await pu.evaluate(() => { const s = document.querySelector('.fl-panel [data-var]');
        return { dir: getComputedStyle(s).direction, o: [...s.options].map((x) => [x.value, x.text, getComputedStyle(x).direction]) }; });
      ok(v.dir === 'ltr' && v.o.length === 2 && v.o.every(([val, t, d]) => t === val && d === 'ltr') && v.o.map((x) => x[0]).join() === '2023+,2017-2022',
        `${tag}: the panel selector and its options run left to right ${JSON.stringify(v)}`);
    }
    // a Latin run inside an Arabic line is isolated (<bdi>, ui.js bidi): a bracket after it no longer jumps to the far end of the
    // line («(AVN BUS 2 (2» on the breaker card). By character rects: «(» left of «A», «)» right of the last «2», on one line
    {
      await pu.evaluate(() => window.__flight.card('cb_avn2_xpndr')); await pu.waitForTimeout(100);
      const q = await pu.evaluate(() => {
        const w = document.createTreeWalker(document.querySelector('.fl-card'), NodeFilter.SHOW_TEXT), out = [];
        const at = (n, i) => { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); return { x: Math.round(b.left), r: Math.round(b.right), y: Math.round(b.top) }; };
        for (let n; (n = w.nextNode());) { const i = n.nodeValue.indexOf('(AVN BUS 2)'); if (i >= 0) out.push({ open: at(n, i), a: at(n, i + 1), two: at(n, i + 9), close: at(n, i + 10) }); }
        // the «اقرأ عنه» line: a space between the bus number in Arabic and the bracket on its left
        const sw = document.createTreeWalker(document.querySelector('.fl-card summary'), NodeFilter.SHOW_TEXT);
        for (let n; (n = sw.nextNode());) { const i = n.nodeValue.indexOf('الإلكترونيات 2'); if (i >= 0) out.ar2 = at(n, i + 13); }
        return { runs: out, ar2: out.ar2 };
      });
      ok(q.runs.length >= 2 && q.runs.every((r) => r.open.x < r.a.x && r.close.x > r.two.x && r.open.y === r.a.y && r.two.y === r.close.y && r.open.y <= r.close.y)   // its title may run over two lines there, still in order
        && q.ar2 && (q.ar2.y !== q.runs[1].close.y || q.ar2.x - q.runs[1].close.r >= 2),   // the narrow side card wraps it at 844x390
        `${tag}: «(AVN BUS 2)» reads in order on the breaker card, brackets around it ${JSON.stringify(q)}`);
      await closeAll(pu);
    }
    // the quiz question «أين: زر فصل الطيار الآلي والتريم (A/P TRIM DISC)؟»: the bracketed Latin name was split over two lines on
    // a phone, each line ordered alone («(A/P TRIM» / «؟(DISC»); isolated and kept on one line now, in order, «؟» on its left.
    // The shuffle is driven (Math.random) so that the first question is that one: every step keeps its element but one, which
    // swaps the element it reaches with the first
    {
      const q = await pu.evaluate(() => {
        const R = Math.random, ask = (k) => { let n = 0; Math.random = () => (n++ === k ? 0 : 0.999999); window.__flight.mode('explore'); window.__flight.mode('quiz'); Math.random = R; return document.querySelector('.fl-modes h3'); };
        let h = null;
        for (let k = 0; k < 400 && !(h && h.textContent.includes('A/P TRIM DISC')); k++) h = ask(k);
        if (!h || !h.textContent.includes('A/P TRIM DISC')) return { text: h && h.textContent };
        const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), at = {};
        const r1 = (n, i) => { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); return { x: Math.round(b.left), r: Math.round(b.right), y: Math.round(b.top) }; };
        for (let n; (n = w.nextNode());) { const t = n.nodeValue, i = t.indexOf('(A/P TRIM DISC)'); if (i >= 0) { at.open = r1(n, i); at.a = r1(n, i + 1); at.c = r1(n, i + 13); at.close = r1(n, i + 14); } const k = t.indexOf('؟'); if (k >= 0) at.qm = r1(n, k); }
        return { text: h.textContent, ...at };
      });
      ok(q.open && q.qm && q.open.y === q.close.y && q.a.y === q.c.y && q.open.x < q.a.x && q.close.x > q.c.x && q.qm.y === q.open.y && q.qm.r <= q.open.x + 1,
        `${tag}: the quiz question keeps «(A/P TRIM DISC)» whole on one line, in order, «؟» on its left ${JSON.stringify(q)}`);
      await pu.evaluate(() => window.__flight.mode('explore'));
    }
    // the view buttons: at every view the pressed one is inside the list (the side column of a phone on its side showed it cut in
    // half, or not at all); on a phone on its side the list shows whole rows only (scroll snap, three rows of 44 px)
    {
      const bad = [];
      for (const [n, part, label] of await pu.evaluate(() => [...document.querySelectorAll('.fl-presets [data-preset]')].map((b) => [b.dataset.preset, Number(b.dataset.part), b.textContent]))) {
        await pu.evaluate(([n, part]) => window.__flight.camera(n, part), [n, part]); await pu.waitForTimeout(220);
        const r = await pu.evaluate(() => {
          const box = document.querySelector('.fl-presets'), q = box.getBoundingClientRect(), cut = []; let pressed = null;
          for (const b of box.querySelectorAll('[data-preset]')) { const r = b.getBoundingClientRect();
            const inside = r.top >= q.top - 0.5 && r.bottom <= q.bottom + 0.5 && r.left >= q.left - 0.5 && r.right <= q.right + 0.5;
            const outside = r.bottom <= q.top + 0.5 || r.top >= q.bottom - 0.5 || r.right <= q.left + 0.5 || r.left >= q.right - 0.5;
            if (!inside && !outside) cut.push(b.textContent); if (b.getAttribute('aria-pressed') === 'true') pressed = inside; }
          return { cut, pressed };
        });
        if (r.pressed !== true) bad.push(`${label}: the pressed button is ${r.pressed === null ? 'missing' : 'not inside the list'}`);
        if (o.touch && o.w > o.h && r.cut.length) bad.push(`${label}: half shown ${r.cut.join(' | ')}`);
      }
      ok(!bad.length, `${tag}: the pressed view button is always inside the list${o.touch && o.w > o.h ? ', and no button shows in part' : ''} ${bad.slice(0, 3).join('; ')}`);
      await pu.evaluate(() => window.__flight.camera('eye'));
    }
    // the near sheets with the longest names (the eye view): no tile shows an English name as its legend, and no tile name is cut (a
    // two-line clamp cut «مضخة الوقود…», «صمام مصدر الضغط…»). The audio jack and the outlet stand on the pedestal (Figure 7-2 items 16
    // and 17), away from the switches: on a wider screen each has a button of its own from the seat, or a sheet too short for tiles, and the
    // jack lies under the stage's lower edge at some sizes (its own view shows it): not tapped there
    {
      const seen = [], alone = [], under = [], bad = [], NAMES = ['aux_jack', 'outlet_12v', 'fuel_pump', 'alt_static'];
      for (const id of NAMES) {   // each tapped at its own place from the seat: the sheet lists what is near the tap
        await closeAll(pu); await pu.evaluate(() => window.__flight.camera('eye')); await pu.waitForTimeout(200);
        const off = await pu.evaluate((id) => { const L = document.querySelector('.fl-hitlayer').getBoundingClientRect(), r = window.__flight.rects().find((q) => q.id === id); return !r || !r.visible || r.y + r.h / 2 > L.height - 1; }, id);
        const ts = await targets(pu, id), p = ts.find((q) => q.own) || (off ? ts.sort((a, b) => (b.kind === 'one') - (a.kind === 'one'))[0] : null);
        if (!p) { if (off) under.push(id); else bad.push({ id, own: 'no button at its own place' }); continue; }
        if (p.kind === 'one') { alone.push(id); continue; }
        if (o.touch) await pu.touchscreen.tap(p.x, p.y); else await pu.mouse.click(p.x, p.y); await pu.waitForTimeout(300);
        const t = await pu.evaluate(() => {
          const en = new Set(window.__flight.controls.controls.map((c) => c.name_en));
          return [...document.querySelectorAll('.fl-sheet .fl-tile')].map((e) => { const l = e.querySelector('.fl-tile-l'), n = e.querySelector('.fl-tile-n');
            return { id: e.dataset.id, l: getComputedStyle(l).display === 'none' ? '' : l.textContent, n: n.textContent, cut: n.scrollHeight > n.clientHeight + 1 }; })
            .map((x) => ({ ...x, en: en.has(x.l) }));
        });
        if (t.some((x) => x.id === id)) seen.push(id); else if (!t.length && (((await st(pu)).sheet) || []).includes(id)) alone.push(id); bad.push(...t.filter((x) => x.en || x.cut || !(x.l || x.n)));
      }
      ok(seen.length >= 1 && seen.length + alone.length + under.length === NAMES.length && !under.some((x) => x !== 'aux_jack') && !bad.length, `${tag}: the near sheet's tiles: no English name as a legend, no name cut (${seen.join(', ')}; with no tiles: ${alone.join(', ') || 'none'}; under the edge: ${under.join(', ') || 'none'}) ${JSON.stringify(bad.slice(0, 4))}`);
      await closeAll(pu); await pu.evaluate(() => window.__flight.camera('eye'));
    }
    // no text node of any card or sheet mixes Arabic and Latin letters outside an isolate (once, at the desk size)
    if (!o.touch) {
      const mixed = await pu.evaluate(() => {
        const out = [], lint = (root, id, where) => { if (!root) return;
          const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let n; (n = w.nextNode());) { const t = n.nodeValue; if (/[A-Za-z]/.test(t) && /[\u0600-\u06FF]/.test(t) && !n.parentElement.closest('bdi,[dir="ltr"],[dir="auto"]')) out.push(`${where} ${id}: ${t.trim().slice(0, 50)}`); }
          // and no isolate is an item of a flex or grid box beside loose text: the text would be an item of its own, its space before
          // the isolate dropped («الإلكترونيات 2(AVN BUS 2)»)
          for (const b of root.querySelectorAll('bdi')) { const p = b.parentElement;
            if (/flex|grid/.test(getComputedStyle(p).display) && [...p.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) out.push(`${where} ${id}: a flex item beside text: ${p.textContent.slice(0, 40)}`); } };
        for (const c of window.__flight.controls.controls) {
          if (window.__flight.card(c.id) !== c.id) continue;
          lint(document.querySelector('.fl-card'), c.id, 'card');
          const b = document.querySelector('.fl-card [data-control]'); if (!b) continue;
          b.click(); lint(document.querySelector('.fl-sheet'), c.id, 'sheet'); document.querySelector('.fl-sheet [data-close]')?.click();
        }
        return out;
      });
      ok(!mixed.length, `${tag}: no card or sheet text mixes Arabic and Latin outside <bdi>, no <bdi> beside loose text in a flex box (${mixed.length}) ${JSON.stringify(mixed.slice(0, 4))}`);
      await closeAll(pu);
    }
    {   // two annunciations in one toast: the comma follows the Latin name on its left and a space parts it from the next one
      // («LOW VOLTS, STBY BAT»), not an Arabic comma against the second name («STBY BAT ،LOW VOLTS»)
      const snap = await pu.evaluate(() => window.__flight.sys.serialize());
      for (const [id, v] of [['master_bat', 'ON'], ['stby_batt', 'ARM'], ['master_bat', 'OFF']]) { await pu.evaluate(([id, v]) => window.__flight.set(id, v), [id, v]); await pu.waitForTimeout(300); }
      await pu.waitForTimeout(100);
      const c = await pu.evaluate(() => {
        const t = document.querySelector('.fl-toast'), names = [...t.querySelectorAll('bdi')].filter((b) => !b.querySelector('bdi')).map((b) => { const x = b.getBoundingClientRect(); return { t: b.textContent, l: x.left, r: x.right, top: x.top }; });
        const out = [], w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
        for (let n; (n = w.nextNode());) for (let i = 0; i < n.data.length; i++) if (/[,،]/.test(n.data[i])) {
          const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const x = g.getBoundingClientRect(), row = names.filter((m) => Math.abs(m.top - x.top) < 6);
          const L = row.filter((m) => m.r <= x.left + 1).sort((a, b) => b.r - a.r)[0], R = row.filter((m) => m.l >= x.right - 1).sort((a, b) => a.l - b.l)[0];
          out.push({ c: n.data[i], L: L && L.t, gapL: L ? Math.round((x.left - L.r) * 10) / 10 : null, R: R && R.t, gapR: R ? Math.round((R.l - x.right) * 10) / 10 : null, last: !R && names.some((m) => m.top > x.top + 6) });
        }
        return { text: t.textContent, names: names.map((m) => m.t), commas: out };
      });
      ok(c.names.includes('LOW VOLTS') && c.names.includes('STBY BAT') && c.commas.length === c.names.length - 1 && c.commas.every((x) => x.L && x.gapL < 1.5 && (x.R ? x.gapR >= 3 : x.last)),
        `${tag}: a toast's Latin names read «A, B»: each comma against the name on its left, a space before the next or the next on the line below («${c.text}» ${JSON.stringify(c.commas)})`);
      await pu.evaluate((s) => window.__flight.sys.restore(s), snap); await pu.waitForTimeout(100);
    }
    if (!o.touch) {   // 2017-2022: the highlight of a round standby dial is a ring just outside its rim, centred on it (it was a square on the
      // panel plane, its sides at the dial's radius: tilted beside the dial in a slanted view and cut across the rim)
      await pu.evaluate(() => window.__flight.variant('2017-2022')); await pu.waitForTimeout(200);
      const res = {};
      for (const id of ['sb_asi', 'sb_ai', 'sb_alt']) {   // the part of the view «panel» that holds the dial (the compass on the glareshield is a part of its own)
        await pu.evaluate((id) => window.__flight.camera('panel', window.__flight.views().find((v) => v.name === 'panel' && (!v.ids || v.ids.includes(id))).part), id); await pu.waitForTimeout(900);
        const h = (await pu.evaluate(() => window.__flight.hits())).find((x) => x.ids.length === 1 && x.ids[0] === id);
        if (!h) { res[id] = 'no own button'; continue; }
        await pu.mouse.move(h.left + h.width / 2, h.top + h.height / 2); await pu.waitForTimeout(200);
        res[id] = await pu.evaluate((id) => {
          const F = window.__flight, L = F.cockpit.layout, c = F.controls.controls.find((x) => x.id === id), f = L.frame(c, 0), r0 = f.w / 2 + 7 * L.s;
          const g = F.cockpit.group.getObjectByName('highlight-select'), p = g.geometry.attributes.position;
          if (!g.visible || !p || !p.count) return { sel: F.state().highlights.select, none: true };
          let dMin = Infinity, dMax = 0, zMin = Infinity;
          for (let i = 0; i < p.count; i++) { const dx = p.getX(i) - f.p[0], dy = p.getY(i) - f.p[1], d = Math.hypot(dx, dy); dMin = Math.min(dMin, d); dMax = Math.max(dMax, d); zMin = Math.min(zMin, p.getZ(i)); }
          return { sel: F.state().highlights.select, rim: +r0.toFixed(4), dMin: +dMin.toFixed(4), dMax: +dMax.toFixed(4) };
        }, id);
      }
      await pu.screenshot({ path: path.join(SHOTS, `${tag}-sb-highlight.png`) });
      await pu.mouse.move(5, 5); await pu.evaluate(() => { window.__flight.variant('2023+'); window.__flight.camera('eye'); }); await pu.waitForTimeout(200);
      ok(Object.entries(res).every(([id, r]) => r && r.sel && r.sel.includes(id) && r.dMin >= r.rim - 1e-4 && r.dMax <= r.rim + 0.0045),
        `${tag}: 2017-2022 the standby dials' highlight is a ring just outside the rim, not a square across it ${JSON.stringify(res)}`);
    }
    if (!o.touch) {   // an annunciation that goes off leaves the toast on show: master ON tells OIL PRESSURE; the engine started at once
      // (primed, cranked until it runs, 15 s of the systems in one go), the toast no longer lists OIL PRESSURE, nor LOW VOLTS of the
      // cranking, both off now (it kept them until its time ran out)
      const snap = await pu.evaluate(() => window.__flight.sys.serialize());
      await pu.evaluate(() => { const F = window.__flight; F.set('master_bat', 'OFF'); }); await pu.waitForTimeout(3000);   // the last toast has gone
      await pu.evaluate(() => { const F = window.__flight; F.set('master_bat', 'ON'); F.set('master_alt', 'ON'); }); await pu.waitForTimeout(300);
      const t0 = await pu.evaluate(() => document.querySelector('.fl-toast').textContent);
      const eng = await pu.evaluate(() => {
        const F = window.__flight, s = F.sys, run = (sec) => { for (let i = 0; i < Math.round(sec * 120); i++) s.step(1 / 120, F.env); };
        s.set('fuel.pump', 'ON'); s.set('eng.mixture', 1); run(3); s.set('eng.mixture', 0); s.set('fuel.pump', 'OFF');
        s.set('eng.mags', 'START'); for (let k = 0; !s.out.eng.running && k < 1200; k++) run(1 / 120);
        s.set('eng.mixture', 1); s.release('eng.mags'); s.set('throttle', 0.3); run(15);
        return { running: s.out.eng.running, annun: s.out.annun.slice() };
      });
      await pu.waitForTimeout(250);
      const t1 = await pu.evaluate(() => { const t = document.querySelector('.fl-toast'); return { on: t.hasAttribute('data-on'), text: t.textContent }; });
      ok(/OIL PRESSURE/.test(t0) && eng.running && !eng.annun.length && !/OIL PRESSURE|LOW VOLTS/.test(t1.text),
        `${tag}: the engine running, the toast no longer tells the annunciations gone off (at master ON «${t0}», now ${JSON.stringify(t1)}, annunciations ${JSON.stringify(eng.annun)})`);
      await pu.evaluate((s) => window.__flight.sys.restore(s), snap); await pu.waitForTimeout(100);
    }
    ok(!pu._errs.length, `${tag}: no console or page error ${pu._errs.slice(0, 3).join(' | ')}`);
    await pu.context().close();
  }

  // ---- the modes' texts come only from the server (the picture boards' «تجريبي» rows were this test's own stub): a subscriber whose
  // /api/cockpit/1 does not answer sees «نصوص هذا الوضع لم تصل بعد» with a retry in the checklist, sim and failures modes,
  // and no placeholder; after the retry the texts the server sends show
  {
    const pk = await open({ ...DESK, paid: true, ckDown: true });
    await enter(pk); await pk.waitForTimeout(300);
    const down = {};
    for (const m of ['check', 'sim', 'fail']) { await pk.evaluate((m) => window.__flight.mode(m), m); await pk.waitForTimeout(250); down[m] = await pk.evaluate(() => { const b = document.querySelector('.fl-modebox'); return { callout: /نصوص هذا الوضع لم تصل بعد/.test(b.textContent), retry: !!b.querySelector('[data-ckretry]'), stub: /تجريبي|Placeholder/.test(document.body.textContent) }; }); }
    pk._ckDown = false;
    await pk.evaluate(() => window.__flight.mode('check')); await pk.waitForTimeout(150);
    await pk.click('.fl-modebox [data-ckretry]'); await pk.waitForTimeout(600);
    const up = await pk.evaluate(() => ({ step: /خطوة تجريبية 1/.test(document.querySelector('.fl-modebox').textContent), callout: /لم تصل بعد/.test(document.querySelector('.fl-modebox').textContent) }));
    ok(Object.values(down).every((d) => d.callout && d.retry && !d.stub) && up.step && !up.callout && pk._ck >= 2,
      `mode texts: with no answer from the server, the checklist, sim and failures modes say the texts have not come and offer a retry, no placeholder anywhere ${JSON.stringify(down)}; after the retry the server's texts show ${JSON.stringify(up)} (${pk._ck} requests)`);
    ok(!pk._errs.filter((e) => !/503/.test(e)).length, `mode texts: no console or page error but the 503 itself ${pk._errs.slice(0, 3).join(' | ')}`);
    await pk.context().close();
  }

  // ---- no WebGL: a message with a way to try again and the lessons' link, no error
  if (!ONLY) {
    const pn = await open({ ...SIZES_ALL[0], paid: false, nogl: true });
    await pn.click('[data-enter]'); await pn.waitForTimeout(300);
    const m = await pn.evaluate(() => ({ box: !!document.querySelector('.fl-nogl'), link: (document.querySelector('.fl-nogl a') || {}).getAttribute?.('href'), retry: !!document.querySelector('.fl-nogl [data-retry]'), app: !!document.querySelector('.fl-app'), screen: window.__flight.screen }));
    ok(m.box && m.link === '/c172/lessons/' && m.retry && !m.app && m.screen === 'start', `no WebGL: a message with «أعد المحاولة» and the lessons' link, no cockpit screen ${JSON.stringify(m)}`);
    ok(!pn._errs.length, `no WebGL: no console or page error ${pn._errs.slice(0, 3).join(' | ')}`);
    await pn.context().close();
  }

  await b.close(); srv.close();
  oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  console.log(`screenshots: ${SHOTS}`);
  console.log(fails.length ? `FLIGHT COCKPIT FAILED: ${fails.length}` : `FLIGHT COCKPIT OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
