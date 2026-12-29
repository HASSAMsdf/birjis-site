// Every operable control of data/cockpit-controls.json on the real flight page (/c172/flight/#fly-cruise) in Chromium
// (SwiftShader), with the aircraft flying on the 6-DOF model (Phase 7, decisions ق190–ق194; docs/flight-contract.md «Phase 7»).
// The controls are operated like a player does it: a real tap, a long press or a drag on the control's own hit button, or on its
// sheet, tile or card in the dock; nothing is operated through window.__flight. A subscriber with placeholder texts.
//   main    the panel 2017-2022 at 1280x800 with the mouse: every operable row of that panel. The steps of each row are the
//           scenarios of the Node check (tools/flight/controls_check.mjs), judged by tools/flight/controls_expect.mjs. Each
//           scenario starts from the same flying state (window.__sim.restore); what a scenario needs first (a softkey row, a
//           NAV source on the CDI, a flight plan) is prepared on that state's systems in Node. The flight runs live during every
//           gesture and is then stepped (__sim.step) for the time the consequence needs.
//   new     the panel 2023+: the rows that exist only there, those that behave differently there, one of each cluster
//   phone   844x390 with touch: one of each cluster and of each kind of control
//   live    the yoke, the rudder and a toe brake held on the cockpit's sheets while the frames run on (ق191)
//   react   the aircraft's own reaction some seconds later, against the same flight left alone
//   lights  the lamps outside, at night, from the outside camera
//   usage: node tests/flight_controls_air_test.js [--write]   --write stores docs/controls-air-check.json; without it the test
//          fails when a row is not ok or the file is stale.
//          AIR_IDS=a,b, AIR_BLOCKS=main,live,react,new,phone,lights and AIR_CASES (of react) run a part (then the file is
//          neither checked nor written)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { SOLO } = require('./lib/ck_page.cjs');
const { pathToFileURL } = require('url');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const { kindOf, springOnly, st, closeAll, viewName, view, targets, findTarget, throughChooser } = require('./lib/ck_drive.cjs');
const { placeholderModes, PAID_ME } = require('./lib/flight_stubs.cjs');

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site'), OUT = path.join(ROOT, 'docs/controls-air-check.json');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const WRITE = process.argv.includes('--write');
const IDS = process.env.AIR_IDS ? process.env.AIR_IDS.split(',') : null, BLOCKS = process.env.AIR_BLOCKS ? process.env.AIR_BLOCKS.split(',') : null;
const PART = !!(IDS || BLOCKS || process.env.AIR_CASES), runs = (b) => !BLOCKS || BLOCKS.includes(b);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const OLD = '2017-2022', NEW = '2023+', HZ = 120;
const oks = [], fails = [], t00 = Date.now();
const secs = () => ((Date.now() - t00) / 1000).toFixed(0) + 's';
const ok = (c, m) => { (c ? oks : fails).push(m); console.log(`${c ? 'ok  ' : 'FAIL'} [${secs()}] ${m}`); return c; };
const r1 = (x, k = 10) => Math.round(x * k) / k;
// what depends on the moment is not stored: numbers ("holds 3002 ft" → "holds # ft"; COM1, NAV2, 27L keep theirs), flaps still moving
const noNums = (s) => String(s).replace(' (moving)', '').replace(/(?<![A-Za-z\d.])[-+−]?\d+(?:\.\d+)?(?![A-Za-z\d])/g, '#');

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const CE = await import(pathToFileURL(path.join(ROOT, 'tools/flight/controls_expect.mjs')).href);
  const CC = await import(pathToFileURL(path.join(ROOT, 'tools/flight/controls_check.mjs')).href);
  const { createSystems } = await import(pathToFileURL(path.join(ROOT, 'sim/systems.js')).href);
  const JCTX = CC.loadCtx(), P = JCTX.P, PAGES = CC.mfdPages(CC.maker(JCTX));
  const ROWS = JCTX.rows, byId = new Map(ROWS.map((c) => [c.id, c])), OPER = ROWS.filter((c) => c.type !== 'display');
  const MODES = await placeholderModes(ROOT);
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

  // ---------------------------------------------------------------- the page, flying
  const DESK = { w: 1280, h: 800, touch: false }, PHONE = { w: 844, h: 390, touch: true };
  async function open(o, variant, set = {}) {
    const ctx = await b.newContext({ viewport: { width: o.w, height: o.h }, isMobile: o.touch, hasTouch: o.touch, deviceScaleFactor: o.dsf || 1, reducedMotion: 'reduce' });
    const pg = await ctx.newPage();
    pg._o = o; pg._errs = []; pg._far = []; pg._t = new Map(); pg._variant = variant;
    pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    pg.on('request', (q) => { const u = q.url(); if (!u.startsWith(U) && !/^(data|blob|about):/.test(u)) pg._far.push(u.slice(0, 120)); });
    const json = (body, status = 200) => (r) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    await pg.route('**/api/auth/me', json(PAID_ME));
    await pg.route('**/api/progress', json({ lessons: {}, parts: [], badges: [], days: [] }));
    await pg.route('**/api/cockpit/1', json({ modes: MODES, facts: {} }));
    await pg.addInitScript(([v, s]) => { localStorage.setItem('birjis-ck-var', v); localStorage.setItem('birjis-flight-settings', JSON.stringify({ v: 1, quality: 'low', ...s })); }, [variant, set]);
    // fewer frames while the main pass runs (the software renderer takes most of the time): window.__gap ms between two frames
    await pg.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.__gap = 0; window.requestAnimationFrame = (cb) => (window.__gap ? setTimeout(() => raf(cb), window.__gap) : raf(cb)); });
    await pg.goto(U + SOLO + '#fly-cruise');
    await pg.waitForFunction('window.__flight && window.__flight.ready && window.__flight.screen === "flight"', null, { timeout: 60000 });
    await pg.waitForFunction('window.__flight.state().fly.world.pending === 0', null, { timeout: 60000 });
    await pg.waitForFunction('!!window.__flight.env.checklists', null, { timeout: 10000 });
    // the overlay («أدوات») put away, as a player does to reach the panel under it
    if (await pg.evaluate(() => { const b = document.querySelector('[data-ctl]'); return !!b && b.offsetParent && b.getAttribute('aria-pressed') === 'true'; })) await pg.click('[data-ctl]');
    // the common flying state: the trimmed cruise start, one second flown
    pg._env = await pg.evaluate((n) => { const s = window.__sim; s.pause(); s.teleport('cruise_3000'); s.step(n); window.__base = s.serialize(); return JSON.parse(JSON.stringify(window.__flight.env)); }, HZ);
    pg._sys = await pg.evaluate(() => window.__base.sys);
    await pg.evaluate(`window.__judge = () => { const a = (${CE.SNAP_SRC})(window.__flight.sys, window.__flight.env), s = window.__sim.state(); return { a, fly: { onGround: s.onGround, crashed: s.crashed, alt: s.alt_ft, kias: s.kias } }; }`);
    return pg;
  }
  const ev = (pg, f, a) => pg.evaluate(f, a);
  const pause = (pg) => ev(pg, () => window.__sim.pause()), resume = (pg) => ev(pg, () => window.__sim.resume());
  const stepSnap = (pg, s) => ev(pg, (n) => { window.__sim.pause(); if (n > 0) window.__sim.step(n); return window.__judge(); }, Math.round(s * HZ));
  const sim = (pg) => ev(pg, () => window.__sim.state());
  const swv = (pg, k) => ev(pg, (k) => { const v = window.__flight.sys.sw[k]; return v === undefined ? null : JSON.parse(JSON.stringify(v)); }, k);
  const restore = (pg, sys, at) => ev(pg, ([sys, at]) => { const s = window.__sim; s.pause(); s.restore(sys ? { ...window.__base, sys } : window.__base); if (at) s.setState({ x_m: at.x_m, z_m: at.z_m }); s.step(12); return window.__judge(); }, [sys || null, at || null]);

  // ---------------------------------------------------------------- gestures: real input only
  const touchOf = async (pg) => (pg._cdp || (pg._cdp = await pg.context().newCDPSession(pg)));
  const pts = (p) => [{ x: p.x, y: p.y, id: 1 }];
  const down = async (pg, p) => { if (pg._o.touch) await (await touchOf(pg)).send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(p) }); else { await pg.mouse.move(p.x, p.y); await pg.mouse.down(); } };
  const move = async (pg, p) => { if (pg._o.touch) await (await touchOf(pg)).send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts(p) }); else await pg.mouse.move(p.x, p.y); };
  const up = async (pg) => { if (pg._o.touch) await (await touchOf(pg)).send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await pg.mouse.up(); };
  const click = async (pg, p) => { if (pg._o.touch) await pg.touchscreen.tap(p.x, p.y); else await pg.mouse.click(p.x, p.y); };
  // the point to press on an element of the page (its middle, scrolled into view, and nothing over it)
  const at = (pg, sel, idx = 0) => ev(pg, ([sel, idx]) => {
    const el = document.querySelectorAll(sel)[idx]; if (!el) return null;
    let r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight || document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) !== el) { el.scrollIntoView({ block: 'center' }); r = el.getBoundingClientRect(); }
    const x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);
    return { x, y, w: r.width, h: r.height, free: !!h && (h === el || el.contains(h)) };
  }, [sel, idx]);
  const until = (pg, f, a, ms = 2500) => pg.waitForFunction(f, a, { timeout: ms, polling: 30 }).then(() => true, () => false);
  const SEC = (id) => `.fl-sheet .fl-sec[data-id="${id}"]`, TILE = (id) => `.fl-sheet .fl-tile[data-id="${id}"]`;

  // the control's hit button at a view of its camera (found once per page, then taken again), the view first
  async function button(pg, c) {
    let t = pg._t.get(c.id);
    if (t) {
      const r = await ev(pg, () => ({ p: window.__flight.rig.preset, n: window.__flight.rig.part }));
      if (r.p !== t.view.preset || r.n !== t.view.part) await view(pg, t.view);
      const now = (await targets(pg, c.id)).sort((a, b) => (b.kind === 'one') - (a.kind === 'one') || b.own - a.own)[0];
      if (now) return { ...now, view: t.view };
    }
    t = await findTarget(pg, c);
    if (t) pg._t.set(c.id, t);
    return t;
  }
  const inSheet = (pg, id) => ev(pg, ([a, b]) => (document.querySelector(b) ? 'tile' : document.querySelector(a) && !document.querySelector(a + ' .fl-pick') ? 'sheet' : ''), [SEC(id), TILE(id)]);
  // the control in an open sheet: its group's, its cluster's or its own, through the sheet's zoom when its centre is covered
  async function openIn(pg, c) {
    let where = await inSheet(pg, c.id);
    if (where) return where;
    let t = await button(pg, c);
    if (!t) return '';
    if (t.kind === 'one' && kindOf(c) !== 'encoder' && kindOf(c) !== 'slider' && kindOf(c) !== 'detents' && kindOf(c) !== 'pad' && !springOnly(c)) return '';
    await click(pg, t);
    await until(pg, () => !!document.querySelector('.fl-sheet'), null, 1500);
    if (t.kind !== 'one') await throughChooser(pg, c);
    where = await inSheet(pg, c.id);
    if (!where && t.kind !== 'one') {
      const z = await at(pg, `.fl-sheet [data-zoom-ids~="${c.id}"]`) || await at(pg, '.fl-sheet [data-zoom]');
      if (z) {
        await click(pg, z); await until(pg, () => !window.__flight.rig.moving, null, 5000); await pg.waitForTimeout(200);
        t = (await targets(pg, c.id)).sort((a, b) => (b.kind === 'one') - (a.kind === 'one') || b.own - a.own)[0];
        if (t) { await click(pg, t); await pg.waitForTimeout(60); if (t.kind !== 'one') await throughChooser(pg, c); where = await inSheet(pg, c.id); }
      }
    }
    return where;
  }
  // the control's sheet from its card (a rotary's own button steps it; its card's button opens every position)
  async function openByCard(pg, c) {
    const t = await button(pg, c);
    if (!t) return '';
    await click(pg, t); await until(pg, () => !!document.querySelector('.fl-card [data-control]'), null, 1500);
    const p = await at(pg, '.fl-card [data-control]');
    if (!p) return '';
    await click(pg, p); await until(pg, (s) => !!document.querySelector(s), SEC(c.id), 1500);
    return inSheet(pg, c.id);
  }
  const posIdx = (pg, id, v) => ev(pg, ([s, v]) => [...document.querySelectorAll(s + ' .fl-pos .fl-big')].findIndex((e) => (e.querySelector('bdi') || e).textContent.trim() === v), [SEC(id), v]);

  // MKR/MUTE pressed during a playback or over a marker stops the sound and does not move the key: the judge says if it did
  const MUTES = new Set(['aud_mkr']);
  // how long a press may take to reach the systems: three browsers on four cores with software rendering once took over 2.5 s. Speed is
  // not what this test judges (flight_perf_test does); a late press is told in the log, and what it did is judged as exactly as before
  const LATE = 10000, late = [], moved = [];
  const reach = async (pg, f, a, id) => { const t = Date.now(), y = await until(pg, f, a, LATE); if (y && Date.now() - t > 2500) late.push(`${id} ${((Date.now() - t) / 1000).toFixed(1)} s`); return y; };
  // one click on a button of the sheet. The badge of a slow page comes up above the sheet and moves it 30 px, more than half a button: a
  // tap aimed just before it misses. As a player does, it is aimed again, once, and only when the button did move and nothing happened
  const clickIn = async (pg, sel, idx, key, id) => {
    const v0 = await swv(pg, key), p = await at(pg, sel, idx);
    if (!p || !p.free) return p ? 'covered' : 'missing';
    await click(pg, p);
    if (await until(pg, ([k, v]) => window.__flight.sys.sw[k] !== v, [key, v0], 400)) return '';
    const q = await at(pg, sel, idx);
    if (q && q.free && Math.hypot(q.x - p.x, q.y - p.y) > Math.min(p.w, p.h) / 4) { moved.push(`${id} ${Math.round(q.y - p.y)} px`); await click(pg, q); }
    return '';
  };
  // a slider taken by its thumb and dragged to v, one of its two ends: half way the value must be half way (it follows the finger), at the
  // end it must be v, and it stays there when let go. The page is right to left, so is the slider
  const THUMB = 16;   // px, Chromium's own thumb
  const slide = async (pg, c, v, again = false) => {
    const sel = `${SEC(c.id)} input.fl-range`, key = c.state_key, { min, max, step } = c.positions, p = await at(pg, sel);
    if (!p || !p.free) return { why: `its slider is ${p ? 'covered' : 'missing'}` };
    const rtl = await ev(pg, (s) => getComputedStyle(document.querySelector(s)).direction === 'rtl', sel), v0 = Number(await swv(pg, key)), mid = (v0 + v) / 2;
    if (Math.abs(v0 - v) < step) return { why: `slider: ${key} is at ${v0} before the drag to ${v}` };
    const X = (val) => p.x + (rtl ? -1 : 1) * ((val - min) / (max - min) - 0.5) * (p.w - THUMB);
    const near = (val, tol, ms) => until(pg, ([k, w, t]) => Math.abs(Number(window.__flight.sys.sw[k]) - w) <= t, [key, val, tol], ms);
    await down(pg, { x: X(v0), y: p.y });
    for (let i = 1; i <= 4; i++) await move(pg, { x: X(v0 + (mid - v0) * i / 4), y: p.y });
    const half = (ms) => near(mid, (max - min) * 0.05 + step / 2, ms);
    if (!(await half(1500))) {   // the sheet moved between the look and the press: again, once; else a slow page has its time
      const q = await at(pg, sel);
      if (!again && q && Math.hypot(q.x - p.x, q.y - p.y) > p.h / 4) { moved.push(`${c.id} ${Math.round(q.y - p.y)} px`); await up(pg); return slide(pg, c, v, true); }
      if (!(await half(LATE))) { const now = await swv(pg, key); await up(pg); return { why: `slider dragged half way to ${v}: ${key} ${r1(v0, 1000)} → ${r1(Number(now), 1000)}, want ${r1(mid, 1000)}` }; }
    }
    const past = 7 * (v === max ? 1 : -1) * (rtl ? -1 : 1);   // a little past the end, as a finger goes
    for (let i = 1; i <= 4; i++) await move(pg, { x: X(mid + (v - mid) * i / 4) + past * i / 4, y: p.y });
    const there = await near(v, 1e-9, LATE); await up(pg);
    return there && (await near(v, 1e-9, LATE)) ? { via: pg._o.touch ? 'slider dragged with a finger' : 'slider dragged' } : { why: `slider dragged to the end: ${key} ${await swv(pg, key)}, want ${v}` };
  };
  // what the yoke's or the pedals' pad must make of its place [right, down] on top of the trimmed rest (ق191): [value, tolerance] each
  const padWant = (c, rest, [x, y]) => (c.id === 'yoke' ? [[rest[0] + y, 0.03], [rest[1] + x, 0.03]] : [[rest[0] + x, 0.1], [Math.max(0, y), 0.03], [Math.max(0, y), 0.03]]).map(([v, t]) => [Math.max(-1, Math.min(1, v)), t]);
  const padIs = ([k, w]) => { const x = window.__flight.sys.sw[k]; return w.every(([v, t], i) => Math.abs(x[i] - v) <= t); };
  // one gesture on control c: { g, ... } → { via, release? } or { why }. via = the way it was reached (told in the log); release() gives
  // back why the control did not let go, or nothing. Every gesture proves that what it did reached the systems: a dead part of a
  // control must not hide behind its other parts (ق217)
  async function gesture(pg, c, g) {
    const kind = kindOf(c), key = c.state_key, nBefore = Number(await swv(pg, key));
    if (g.g === 'tap' || g.g === 'hold') {
      const t = (await inSheet(pg, c.id)) ? null : await button(pg, c);
      let p = null, via = '';
      if (t && t.kind === 'one') { p = t; via = 'own button'; }
      else {
        const w = await openIn(pg, c);
        if (!w) return { why: t ? `not in the sheet of ${JSON.stringify(t.ids.slice(0, 4))}` : 'no hit button' };
        p = await at(pg, w === 'tile' ? TILE(c.id) : `${SEC(c.id)} .fl-press`); via = w;
        if (!p || !p.free) return { why: `its ${w} key is ${p ? 'covered' : 'missing'}` };
      }
      if (g.g === 'tap') {
        if (t && t.kind === 'one') await click(pg, p); else await clickIn(pg, via === 'tile' ? TILE(c.id) : `${SEC(c.id)} .fl-press`, 0, key, c.id);
        const done = c.value !== undefined ? await reach(pg, ([k, v]) => window.__flight.sys.sw[k] === v, [key, c.value], c.id) : await reach(pg, ([k, n]) => Number(window.__flight.sys.sw[k]) === n, [key, nBefore + 1], c.id);
        return done ? { via } : { why: `${via}: ${key} ${nBefore} → ${await swv(pg, key)} after one tap` };
      }
      await down(pg, p);
      if (!(await reach(pg, ([k, n]) => Number(window.__flight.sys.sw[k]) === n, [key, nBefore + 1], c.id))) { await up(pg); return { why: `${via}: held, ${key} stayed ${nBefore}` }; }
      return { via: via + ' held', release: () => up(pg) };
    }
    if (g.g === 'push') {
      if (!(await openIn(pg, c))) return { why: 'no sheet' };
      const n0 = Number(await swv(pg, key + '.push')) || 0, w = await clickIn(pg, `${SEC(c.id)} .fl-push`, 0, key + '.push', c.id);
      if (w) return { why: `its push button is ${w}` };
      return (await reach(pg, ([k, n]) => Number(window.__flight.sys.sw[k]) === n, [key + '.push', n0 + 1], c.id)) ? { via: 'push in its sheet' } : { why: `${key}.push stayed ${n0}` };
    }
    if (g.g === 'turn') {
      // a small turn of a knob with a button of its own: a drag up or down on it (12 px a click); else its sheet's − and +
      const t = kind === 'encoder' && Math.abs(g.n) <= 3 && !(await inSheet(pg, c.id)) ? await button(pg, c) : null;
      if (t && t.kind === 'one') {
        const s = g.n > 0 ? -1 : 1, n = Math.abs(g.n);
        await down(pg, t);
        for (let i = 1; i <= n; i++) await move(pg, { x: t.x, y: t.y + s * (12 * i + 2) });
        await up(pg);
        if (await reach(pg, ([k, v]) => Number(window.__flight.sys.sw[k]) === v, [key, nBefore + g.n], c.id)) return { via: 'drag on its own button' };
        return { why: `drag of ${g.n} clicks: ${key} ${nBefore} → ${await swv(pg, key)}` };
      }
      if (!(await openIn(pg, c))) return { why: 'no sheet' };
      for (let i = 0; i < Math.abs(g.n); i++) { const w = await clickIn(pg, `${SEC(c.id)} .fl-step`, g.n > 0 ? 1 : 0, key, c.id); if (w) return { why: `its ${g.n > 0 ? '+' : '−'} is ${w}` }; }
      await pg.waitForTimeout(30);
      return (await reach(pg, ([k, v]) => Number(window.__flight.sys.sw[k]) !== v, [key, nBefore], c.id)) ? { via: 'sheet − +' } : { why: `${key} stayed ${nBefore}` };
    }
    if (g.g === 'move') {   // the map joystick's pad, held off the centre until the pointer has moved
      if (!(await openIn(pg, c))) return { why: 'no sheet' };
      const p = await at(pg, `${SEC(c.id)} .fl-joy`);
      if (!p || !p.free) return { why: `its pad is ${p ? 'covered' : 'missing'}` };
      const ptr = () => ev(pg, (u) => { const av = window.__flight.sys.out.av, m = u === 'mfd' ? av.mfd.map : av.pfd.inset; return m && m.pan && m.pointer ? { x: m.pointer.x_m, z: m.pointer.z_m, up: av.mfd.map.up_deg } : null; }, c.unit);
      if (!(await until(pg, (u) => { const av = window.__flight.sys.out.av, m = u === 'mfd' ? av.mfd.map : av.pfd.inset; return !!(m && m.pan && m.pointer); }, c.unit, LATE))) return { why: 'its map is not panning' };
      const a = await ptr();
      await down(pg, { x: p.x + g.d[0] / 2 * p.w * 0.45, y: p.y + g.d[1] / 2 * p.h * 0.45 });
      await reach(pg, ([u, a]) => { const av = window.__flight.sys.out.av, m = u === 'mfd' ? av.mfd.map : av.pfd.inset; return !!(m && m.pointer) && Math.hypot(m.pointer.x_m - a.x, m.pointer.z_m - a.z) > 1; }, [c.unit, a], c.id);
      await up(pg);
      // on the screen: right and down (the map may be turned), each way as asked
      const b = await ptr(), t = a.up * Math.PI / 180, e = b ? b.x - a.x : 0, n = b ? a.z - b.z : 0, right = e * Math.cos(t) - n * Math.sin(t), dn = -(e * Math.sin(t) + n * Math.cos(t));
      return right * g.d[0] > 0 && dn * g.d[1] > 0 ? { via: 'pad in its sheet' } : { why: `its pad held at ${JSON.stringify(g.d)}: the map pointer went ${r1(right, 1)} m right, ${r1(dn, 1)} m down` };
    }
    if (g.g === 'pad') {   // the yoke's or the pedals' pad: the first position presses, the next ones drag, null lets go
      if (!g.v) {   // let go: the yoke is back at the trimmed rest, the brakes are off and the rudder is not where the foot held it
        await up(pg); pg._pad = false;
        const [rest, held] = [pg._rest, pg._held], back = await reach(pg, ([k, r, h, yoke]) => { const x = window.__flight.sys.sw[k]; return yoke ? x.every((v, i) => Math.abs(v - r[i]) <= 0.03) : x[1] === 0 && x[2] === 0 && (Math.abs(h[0]) < 0.2 || Math.abs(x[0] - r[0] - h[0]) > 0.1); }, [key, rest, held, c.id === 'yoke'], c.id);
        return back ? { via: 'pad in its sheet' } : { why: `its pad let go: ${key} ${JSON.stringify(await swv(pg, key))}, at rest ${JSON.stringify(rest)}` };
      }
      if (!(await openIn(pg, c))) return { why: 'no sheet' };
      // the whole pad in sight, as a player scrolls it; measured again when the page moved it meanwhile (the badge of a slow page)
      const sight = async () => { await ev(pg, (sel) => { const e = document.querySelector(sel); if (e) e.scrollIntoView({ block: 'center' }); }, `${SEC(c.id)} .fl-pad`); return at(pg, `${SEC(c.id)} .fl-pad`); };
      let p = pg._pad ? pg._padAt : await sight();
      if (!p || !p.free) return { why: `its pad is ${p ? 'covered' : 'missing'}` };
      // the whole travel is under the finger: the pad's four ends are on the screen, inside its sheet
      const cutOf = (p) => ev(pg, ({ x, y, w, h }) => [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(([i, j]) => { const e = document.elementFromPoint(x + i * w * 0.48, y + j * h * 0.48); return !e || !e.closest('.fl-pad'); }).length, p);
      let cut = pg._pad ? 0 : await cutOf(p);
      if (cut) { await pg.waitForTimeout(300); p = await sight(); cut = await cutOf(p); }
      pg._padAt = p;
      if (cut) return { why: `its pad (${Math.round(p.w)} px) is cut by the sheet: ${cut} of its 4 ends cannot be reached` };
      const q = { x: p.x + g.v[0] * p.w / 2, y: p.y + g.v[1] * p.h / 2 };
      const first = !pg._pad; if (first) { pg._rest = await swv(pg, key); await down(pg, q); pg._pad = true; } else await move(pg, q);
      pg._held = g.v; await pg.waitForTimeout(40);
      const want = padWant(c, pg._rest, g.v);
      if (first && !g.again && !(await until(pg, padIs, [key, want], 1500))) {   // the sheet moved between the look and the press: again, once
        const y = await ev(pg, (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return r.top + r.height / 2; }, `${SEC(c.id)} .fl-pad`);
        if (Math.abs(y - p.y) > 4) { moved.push(`${c.id} ${Math.round(y - p.y)} px`); await up(pg); pg._pad = false; await pg.waitForTimeout(60); return gesture(pg, c, { ...g, again: true }); }
      }
      return (await reach(pg, padIs, [key, want], c.id)) ? { via: 'pad in its sheet' } : { why: `its pad at ${JSON.stringify(g.v)}: ${key} ${JSON.stringify(await swv(pg, key))}, want ${JSON.stringify(want.map((w) => r1(w[0], 100)))}` };
    }
    if (g.g === 'foot') {   // a toe brake button of the pedals' sheet, held
      if (!(await openIn(pg, c))) return { why: 'no sheet' };
      const p = await at(pg, `${SEC(c.id)} .fl-pos .fl-big`, g.i);
      if (!p || !p.free) return { why: `its brake button is ${p ? 'covered' : 'missing'}` };
      const foot = (v) => reach(pg, ([k, i, v]) => { const x = window.__flight.sys.sw[k]; return x[1 + i] === v && x[2 - i] === 0; }, [key, g.i, v], c.id), side = g.i ? 'right' : 'left';
      await down(pg, p);
      if (!(await foot(1))) { const x = await swv(pg, key); await up(pg); return { why: `its ${side} brake button held: ${key} ${JSON.stringify(x)}` }; }
      return { via: 'brake button in its sheet', release: async () => { await up(pg); return (await foot(0)) ? '' : `its ${side} brake button let go: ${key} ${JSON.stringify(await swv(pg, key))}`; } };
    }
    if (g.g === 'met') {   // both halves together: the combined control of the MET sheet, held
      if (!(await openIn(pg, c))) return { why: 'no sheet' };
      const p = await at(pg, `.fl-sheet .fl-met [data-met="${g.v}"]`);
      if (!p || !p.free) return { why: `the combined control is ${p ? 'covered' : 'missing'}` };
      await down(pg, p);
      if (!(await until(pg, ([k, v]) => window.__flight.sys.sw[k] === v, [key, g.v]))) { await up(pg); return { why: `held, ${key} is ${await swv(pg, key)}` }; }
      return { via: 'both halves held in its sheet', release: () => up(pg) };
    }
    if (g.g === 'spring') {   // a position that springs back, held
      const t = springOnly(c) || (await inSheet(pg, c.id)) ? null : await button(pg, c), first = Object.keys(c.momentary_to)[0] === g.v;
      let p, via;
      if (t && t.kind === 'one' && first) { p = t; via = 'long press on its own button'; }
      else {
        if (!(await openIn(pg, c)) && !(await openByCard(pg, c))) return { why: 'no sheet' };
        p = await at(pg, `${SEC(c.id)} .fl-pos .fl-big`, await posIdx(pg, c.id, g.v)); via = 'sheet position held';
        if (!p || !p.free) return { why: `its ${g.v} is ${p ? 'covered' : 'missing'}` };
      }
      await down(pg, p);
      if (!(await until(pg, ([k, v]) => window.__flight.sys.sw[k] === v, [key, g.v], 4000))) { await up(pg); return { why: `${via}: ${key} is ${await swv(pg, key)}, want ${g.v}` }; }
      return { via, release: () => up(pg) };
    }
    if (g.g === 'set') {
      const is = (v) => until(pg, ([k, v]) => { const x = window.__flight.sys.sw[k]; return x === v || (typeof v === 'number' && Number(x) === v); }, [key, v]);
      if (kind === 'slider') return (await openIn(pg, c)) ? slide(pg, c, g.v) : { why: 'no sheet' };
      let w = await inSheet(pg, c.id);
      if (!w) {
        const t = await button(pg, c);
        if (!t) return { why: 'no hit button' };
        if (t.kind === 'one' && kind === 'positions') {
          await click(pg, t);
          if (await until(pg, ([k, v]) => window.__flight.sys.sw[k] === v, [key, g.v], c.positions.length > 2 || MUTES.has(c.id) ? 200 : 2500)) return { via: 'own button' };
          if (MUTES.has(c.id)) return { via: 'own button' };
          if (c.positions.length === 2) return { why: `own button: ${key} ${await swv(pg, key)}, want ${g.v}` };
          w = await openByCard(pg, c);
        } else w = await openIn(pg, c);
      }
      if (!w) return { why: 'no sheet' };
      if (w === 'tile') {
        if (MUTES.has(c.id)) {   // the audio panel at its true size (IM 172S NAV III Figure 7-2 item 10) opens as tiles here: one press, judged as on its own button
          const p = await at(pg, TILE(c.id));
          if (!p || !p.free) return { why: `its tile is ${p ? 'covered' : 'missing'}` };
          await click(pg, p); await until(pg, ([k, v]) => window.__flight.sys.sw[k] === v, [key, g.v], 200);
          return { via: 'tile' };
        }
        const cw = await clickIn(pg, TILE(c.id), 0, key, c.id);
        if (cw) return { why: `its tile is ${cw}` };
        return (await is(g.v)) ? { via: 'tile' } : { why: `tile: ${key} ${await swv(pg, key)}, want ${g.v}` };
      }
      const i = await posIdx(pg, c.id, kind === 'detents' ? `${g.v}°` : String(g.v)), cw = i < 0 ? 'missing' : await clickIn(pg, `${SEC(c.id)} .fl-pos .fl-big`, i, key, c.id);
      if (cw) return { why: `its ${g.v} is ${cw}` };
      return (await is(g.v)) ? { via: 'sheet position' } : { why: `sheet: ${key} ${await swv(pg, key)}, want ${g.v}` };
    }
    return { why: `unknown gesture ${g.g}` };
  }

  // ---------------------------------------------------------------- a scenario of the Node check as gestures
  const HOLD = new Set(['ptt', 'ptt_left', 'hand_mic', 'ap_disc', 'cws']);
  function gesturesOf(c, ops) {
    const calls = [];
    for (const op of ops) {
      if (op.env) return null;   // an impact: not a control, nothing to operate
      const rec = new Proxy({}, { get: (_, k) => (id, a) => { calls.push({ k, a, settle: op.settle }); } });
      op.do(rec);
    }
    const out = [], spr = c.momentary_to || {};
    for (let i = 0; i < calls.length; i++) {
      const o = calls[i], n = calls[i + 1];
      if (o.k === 'press') {
        const rel = n && n.k === 'release'; if (rel) i++;
        if (c.type === 'knob') out.push({ g: 'push' });
        else if (HOLD.has(c.id) || o.settle) out.push({ g: 'hold', settle: o.settle });
        else out.push({ g: 'tap' });
      } else if (o.k === 'turn') out.push({ g: 'turn', n: o.a });
      else if (o.k === 'move') out.push({ g: 'move', d: o.a });
      else if (o.k === 'set' && o.a in spr) { if (n && n.k === 'release') i++; out.push({ g: 'spring', v: o.a, settle: o.settle }); }
      else if (o.k === 'set') out.push({ g: 'set', v: o.a, settle: o.settle });
    }
    return out;
  }
  // the rows whose Node steps are not one gesture each: the pads and the two halves of the electric trim
  const MET = (id) => [
    { name: 'one half alone', gs: [{ g: 'spring', v: 'NOSE UP' }, { g: 'spring', v: 'NOSE DN' }] },
    { name: 'both halves', gs: [{ g: 'met', v: 'NOSE UP' }, { g: 'met', v: 'NOSE DN' }] },
    { name: 'both halves with the AP on', setup: (s) => { s.press('afcs_ap'); s.release('afcs_ap'); }, gs: [{ g: 'met', v: 'NOSE UP' }] }];
  const OWN = {
    yoke: [{ name: 'pull, push, roll', gs: [{ g: 'pad', v: [-0.4, 0.6] }, { g: 'pad', v: [0.7, -0.5] }, { g: 'pad', v: null }] }],
    pedals: [{ name: 'rudder and brakes', gs: [{ g: 'pad', v: [0.9, 0] }, { g: 'pad', v: [-0.5, 0.8] }, { g: 'pad', v: null }, { g: 'foot', i: 0 }, { g: 'foot', i: 1 }] }],
    met_trim_a: MET('met_trim_a'), met_trim_b: MET('met_trim_b'),
  };

  // runs the scenarios of row c on this page; res = { ok, how, ways, steps, why }
  async function runRow(pg, c, opt = {}) {
    const ways = [], hows = [], bad = [];
    let effect = false, steps = 0, minAlt = Infinity;
    const list = OWN[c.id] || CC.scenarios(c, JCTX, PAGES).slice();
    // a slider: the Node steps turn it by its − and +, so its thumb is dragged too, to both ends
    if (kindOf(c) === 'slider') list.push({ name: 'dragged to both ends', drag: true, gs: [{ g: 'set', v: c.positions.max }, { g: 'set', v: c.positions.min }] });
    for (const sc of list) {
      if (sc.states && !sc.states.includes('air')) continue;
      if (opt.max && steps >= opt.max) break;
      // the scenario's own preparation on the flying state's systems (Node), with the page's own env
      const env = { ...pg._env, ...(sc.env || {}) };
      let sys = null, ops = sc.ops;
      if (sc.setup || typeof sc.ops === 'function') {
        const s = createSystems(P, { controls: JCTX.C, variant: pg._variant, seed: 1, start: 'air', env, avionics: JCTX.AV, world: JCTX.W });
        s.restore(pg._sys); s.step(1 / 60, env);
        if (sc.setup) { sc.setup(s, env); sys = s.serialize(); }
        if (typeof ops === 'function') ops = ops(s);
      }
      const gs = sc.gs || gesturesOf(c, ops);
      if (!gs) continue;
      if (opt.fresh || pg._pad) { if (pg._pad) { await up(pg); pg._pad = false; } }
      let A = (await restore(pg, sys, sc.env)).a;
      for (const g of gs) {
        await resume(pg);
        const r = await gesture(pg, c, g);
        const wait = g.settle ?? CC.SETTLE[c.id] ?? 0.1;
        const verdict = async (from) => {
          const now = await stepSnap(pg, wait), j = CE.judge(c, from, now.a, JCTX);
          steps++; minAlt = Math.min(minAlt, now.fly.alt);
          if (!j.ok) bad.push(`${sc.name}: ${j.how}`);
          if (j.effect) { effect = true; if (!sc.drag && !hows.includes(noNums(j.how))) hows.push(noNums(j.how)); }   // the file's words are those of the Node check's steps
          if (now.fly.onGround || now.fly.crashed) bad.push(`${sc.name}: no longer flying (${JSON.stringify(now.fly)})`);
          return now.a;
        };
        if (r.why) { await pause(pg); bad.push(`${sc.name}, ${g.g}${g.v !== undefined ? ' ' + JSON.stringify(g.v) : ''}: ${r.why}`); break; }
        if (!ways.includes(r.via)) ways.push(r.via);
        // the selector: which tank feeds is measured from the moment it moved (the engine drew on the old one until the tap)
        if (c.id === 'fuel_selector') { const m = (await stepSnap(pg, 0)).a; A = { ...A, out: { ...A.out, fuel: m.out.fuel } }; }
        if (r.release) { const M = await verdict(A); await resume(pg); const kept = await r.release(); if (kept) bad.push(`${sc.name}, ${g.g}: ${kept}`); await pg.waitForTimeout(30); A = await verdict(M); }
        else A = await verdict(A);
      }
    }
    if (pg._pad) { await up(pg); pg._pad = false; }
    await pause(pg);
    if (pg._errs.length) { bad.push(pg._errs.splice(0).join(' | ')); }
    const good = !bad.length && effect;
    return { ok: good, ways: ways.sort(), hows: hows.slice(0, 3), steps, minAlt, why: bad.length ? [...new Set(bad)].slice(0, 4).join(' ;; ') : effect ? '' : 'no step changed anything the crew can see' };
  }
  const RES = {};
  // the rows shared by one or two pages of the same kind (each page takes the next group of rows that share a camera)
  async function runRows(pages, tag, rows, opt) {
    let good = 0, steps = 0, minAlt = Infinity; const badIds = [], groups = new Map();
    for (const c of rows) { if (IDS && !IDS.includes(c.id)) continue; if (!groups.has(c.camera)) groups.set(c.camera, []); groups.get(c.camera).push(c); }
    const queue = [...groups.values()].flatMap((g) => { const n = Math.ceil(g.length / 8), o = []; for (let i = 0; i < n; i++) o.push(g.slice(i * 8, i * 8 + 8)); return o; });
    await Promise.all(pages.map(async (pg, i) => {
      await ev(pg, () => { window.__gap = 150; });
      for (let g; (g = queue.shift());) for (const c of g) {
        const t0 = Date.now(), r = await runRow(pg, c, opt);
        await closeAll(pg);
        steps += r.steps; minAlt = Math.min(minAlt, r.minAlt);
        if (r.ok) good++; else badIds.push(c.id);
        (RES[c.id] = RES[c.id] || []).push({ tag, variant: pg._variant, ...r });
        console.log(`${r.ok ? '  ok ' : '  BAD'} [${secs()}] ${tag} #${i + 1} ${c.id} (${r.steps} steps, ${((Date.now() - t0) / 1000).toFixed(1)} s) ${r.ok ? r.ways.join(', ') : r.why}`);
      }
      await ev(pg, () => { window.__gap = 0; });
      ok(!pg._far.length, `${tag} #${i + 1}: no request to another host ${pg._far.slice(0, 3).join(' ')}`);
    }));
    ok(!badIds.length, `${tag}: ${good} of ${good + badIds.length} controls work in flight, ${steps} judged steps, lowest altitude ${r1(minAlt, 1)} ft ${badIds.join(' ')}`);
  }
  const inVar = (v) => OPER.filter((c) => !c.variant || c.variant === v);

  // ================================================================ main: 2017-2022 at 1280x800
  let desk = null;
  const deskPage = async () => desk || (desk = await open(DESK, OLD));
  if (runs('main')) {
    const two = IDS && IDS.length < 6 ? null : await open(DESK, OLD);
    await runRows([await deskPage(), two].filter(Boolean), `${OLD} 1280x800`, inVar(OLD));
    if (two) await two.context().close();
  }

  // ================================================================ live: what the hands hold in the cockpit while the flight runs
  // on (the auto-rudder and the overlay act in the same frames): the yoke, the rudder pedals and the toe brakes of the sheets
  const REACT = {};
  const react = (id, good, text, nums) => { (REACT[id] = REACT[id] || []).push({ ok: !!good, text }); return ok(good, `react ${id}: ${text} (${nums})`); };
  const J1 = (o) => JSON.stringify(o, (k, v) => (typeof v === 'number' ? r1(v) : v));
  const look = (pg) => ev(pg, () => { const s = window.__sim.state(), o = window.__flight.sys.out, a = o.ap; return { t: s.t, alt: s.alt_ft, msl: s.msl_ft, kias: s.kias, gs: s.gs_kt, vs: s.vs_fpm, pitch: s.pitch, roll: s.roll, hdg: s.hdg, x: s.x_m, z: s.z_m, rpm: s.rpm, thrust: s.thrust_n, flaps: s.flaps_deg, slip: s.slip,
    run: o.eng.running, l: o.fuel.l_gal, r: o.fuel.r_gal, trim: o.trim, on: a.on, lat: a.lmode, vert: a.vmode, ground: s.onGround, crashed: s.crashed }; });
  const fly = async (pg, s) => { await ev(pg, () => window.__sim.pause()); for (let n = Math.round(s * HZ); n > 0; n -= 1200) await ev(pg, (k) => { window.__sim.step(k); }, Math.min(n, 1200)); return look(pg); };
  // the flight runs live (in frames) until it has flown s seconds; the hands stay as they are
  const live = async (pg, s) => { const t = await ev(pg, () => { window.__sim.resume(); return window.__sim.state().t; }); await until(pg, (t) => window.__sim.state().t >= t, t + s, 60000); await pause(pg); return look(pg); };
  const liveB = async () => {
    if (!(runs('live') && !IDS)) return;
    const pg = await deskPage(), yoke = byId.get('yoke'), ped = byId.get('pedals');
    await restore(pg);
    const rest = { y: await swv(pg, 'ctl.yoke'), p: await swv(pg, 'ctl.pedals') };
    await gesture(pg, yoke, { g: 'pad', v: [0.5, 0] }); const y1 = await live(pg, 0.6), yh = await swv(pg, 'ctl.yoke');
    await gesture(pg, yoke, { g: 'pad', v: null }); await live(pg, 0.2);
    const ya = await swv(pg, 'ctl.yoke');
    ok(yh[1] > 0.45 && y1.roll > 5 && Math.abs(ya[0] - rest.y[0]) < 1e-6 && Math.abs(ya[1] - rest.y[1]) < 1e-6, `live yoke sheet: held right ${J1(yh)} the aircraft rolls to ${r1(y1.roll)} deg, let go it is back where the trim had it (${rest.y.map((v) => v.toFixed(4))} → ${ya.map((v) => v.toFixed(4))})`);
    // the page moves the sheet under a held pad (pushed here by hand: the badge of a slow page is over the scene now and moves no
    // sheet, which the next check holds): the yoke stays where the hand is
    await restore(pg); await gesture(pg, yoke, { g: 'pad', v: [0, 0.5] });
    const b0 = await swv(pg, 'ctl.yoke'), top = () => ev(pg, () => document.querySelector('.fl-sec[data-id="yoke"] .fl-pad').getBoundingClientRect().top);
    const shove = (px) => ev(pg, (px) => { document.querySelector('.fl-dock').style.translate = px ? `0 ${px}px` : ''; }, px);
    const t0 = await top(); await shove(30); const t1 = await top();
    await move(pg, { x: pg._padAt.x + 1, y: pg._padAt.y + 0.25 * pg._padAt.h }); await pg.waitForTimeout(40);
    const b1 = await swv(pg, 'ctl.yoke');
    await shove(0); await gesture(pg, yoke, { g: 'pad', v: null }); await closeAll(pg);   // the sheet lies over the drawer, where the views are
    ok(Math.abs(t1 - t0) > 10 && Math.abs(b1[0] - b0[0]) < 0.03, `live yoke sheet: the sheet moved ${r1(t1 - t0, 1)} px under the held pad and the yoke stayed (${b0[0].toFixed(2)} → ${b1[0].toFixed(2)})`);
    // the badge of a slow page comes and goes with the frames: once it has come, its row stays, so the buttons under a finger do not move
    await restore(pg); await ev(pg, () => { window.__gap = 300; window.__sim.resume(); });
    const came = await until(pg, () => !document.querySelector('[data-slow]').hidden, null, 30000);
    await openIn(pg, byId.get('throttle'));
    // it must be in sight, then gone from sight, and still marked hidden when measured (the page may bring it back in between: again)
    const bd = await ev(pg, async () => {
      const e = document.querySelector('[data-slow]'), top = () => document.querySelector('.fl-sec[data-id="throttle"] .fl-step').getBoundingClientRect().top;
      const sight = () => { const s = getComputedStyle(e); return s.display !== 'none' && s.visibility === 'visible'; }, wait = () => new Promise((r) => setTimeout(r, 120));
      let r = null;
      for (let n = 0; n < 10; n++) {
        e.hidden = false; await wait(); if (e.hidden) continue;
        const on = sight(), a = top(); e.hidden = true; const now = sight(); await wait(); if (!e.hidden) continue;
        r = { on, off: !now && !sight(), by: top() - a, tries: n + 1 }; break;   // gone at once: not one frame later (reduced motion)
      }
      return r;
    }) || { on: false, off: false, by: NaN };
    await ev(pg, () => { window.__gap = 0; }); await pause(pg); await closeAll(pg);
    ok(came && bd.on && bd.off && Math.abs(bd.by) < 1, `live: the badge of a slow page goes (in sight ${bd.on}, then ${!bd.off}; try ${bd.tries}) and the sheet's buttons stay where they were (moved ${r1(bd.by, 1)} px)`);
    // the trimmed flight after a touch of the yoke's sheet: the wings stay level hands off (a yoke left at 0 rolls into a spiral)
    await restore(pg); await gesture(pg, yoke, { g: 'pad', v: [0, 0.02] }); await gesture(pg, yoke, { g: 'pad', v: null });
    const y2 = await fly(pg, 60);
    ok(Math.abs(y2.roll) < 10, `yoke sheet touched and let go: 60 s later the bank is ${r1(y2.roll)} deg, ${r1(y2.alt, 1)} ft`);
    await closeAll(pg); await restore(pg);
    await gesture(pg, ped, { g: 'pad', v: [0.6, 0] }); const p0 = await swv(pg, 'ctl.pedals'), p1 = await live(pg, 1.5), ph = await swv(pg, 'ctl.pedals');
    await gesture(pg, ped, { g: 'pad', v: null }); const p2 = await live(pg, 6);
    ok(p0[0] > 0.55 && Math.abs(ph[0] - p0[0]) < 0.02 && p1.hdg > 91, `live pedals sheet: right rudder held for 1.5 s stays ${r1(p0[0], 100)} → ${r1(ph[0], 100)} (nothing works against the foot), the nose goes right to ${r1(p1.hdg)} deg`);
    ok(Math.abs(p2.slip) < 0.3, `live pedals sheet: let go, the ball is back in the middle by itself (slip ${r1(p2.slip, 100)})`);
    await restore(pg);
    const f = await gesture(pg, ped, { g: 'foot', i: 0 }), f0 = await swv(pg, 'ctl.pedals'); await live(pg, 1.2);
    const f1 = await swv(pg, 'ctl.pedals'); if (f.release) await f.release(); await live(pg, 0.2);
    const f2 = await swv(pg, 'ctl.pedals');
    ok(f0[1] === 1 && f1[1] === 1 && f2[1] === 0, `live left toe brake held in the sheet for 1.2 s in the air: ${f0[1]} → ${f1[1]}, let go ${f2[1]}`);
    await closeAll(pg);
    ok(!pg._errs.length, `live: no console or page error ${pg._errs.splice(0).join(' | ')}`);
  };

  // ================================================================ react: what the aircraft does some seconds later
  // the state a reaction starts from: the cruise, or another place (setState), with a preparation on the systems; then the same
  // time flown without the gesture is the comparison
  async function begin(pg, o = {}) {
    await closeAll(pg);
    await ev(pg, (o) => { const s = window.__sim; s.pause(); s.restore(o.gnd ? window.__gnd : o.fin ? window.__fin : window.__base); if (o.at) s.setState(o.at); s.step(12); }, { gnd: !!o.gnd, fin: !!o.fin, at: o.at || null });
    if (o.setup) {
      const [env, sys] = await ev(pg, () => [JSON.parse(JSON.stringify(window.__flight.env)), window.__sim.serialize().sys]);
      const s = createSystems(P, { controls: JCTX.C, variant: pg._variant, seed: 1, start: 'air', env, avionics: JCTX.AV, world: JCTX.W });
      s.restore(sys); s.step(1 / 60, env); o.setup(s, env);
      await ev(pg, (sys) => { const s = window.__sim; s.restore({ ...s.serialize(), sys }); s.step(12); }, s.serialize());
    }
    return look(pg);
  }
  const act = async (pg, id, g) => { const r = await gesture(pg, byId.get(id), g); if (r.why) throw new Error(`${id} ${JSON.stringify(g)}: ${r.why}`); return r; };
  const free = new Map();   // the flight left alone for s seconds from the cruise
  const alone = async (pg, s, o = {}) => { const k = JSON.stringify([s, o]); if (!free.has(k)) { await begin(pg, o); free.set(k, await fly(pg, s)); } return free.get(k); };
  const bright = (pg, u) => ev(pg, async (u) => { window.__flight.displays.invalidate(); for (let i = 0; i < 6; i++) await new Promise((r) => requestAnimationFrame(r)); const c = window.__flight.displays[u], t = document.createElement('canvas'); t.width = 64; t.height = 48; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 64, 48); const d = g.getImageData(0, 0, 64, 48).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 60) n++; return n / (64 * 48); }, u);
  const TAP = { g: 'tap' };
  const CASES = {
    async throttle(pg) {
      const c = await alone(pg, 8); await begin(pg); await act(pg, 'throttle', { g: 'set', v: 0 }); const a = await fly(pg, 8);
      react('throttle', a.rpm < c.rpm - 500 && a.kias < c.kias - 3 && a.vs < -500, 'closed: the revolutions and the thrust fall, the aircraft slows and sinks', `${r1(c.rpm, 1)} → ${r1(a.rpm, 1)} RPM, ${r1(c.kias)} → ${r1(a.kias)} KIAS, ${r1(a.vs, 1)} fpm after 8 s`);
      await begin(pg); await act(pg, 'throttle', { g: 'set', v: 1 }); const f = await fly(pg, 8);
      react('throttle', f.rpm > c.rpm + 150 && f.alt > c.alt + 20, 'full: the revolutions and the thrust rise, the aircraft climbs', `${r1(f.rpm, 1)} RPM, ${r1(f.alt, 1)} ft, ${r1(f.vs, 1)} fpm after 8 s`);
    },
    async mixture(pg) {
      await begin(pg); await act(pg, 'mixture', { g: 'set', v: 0 }); const a = await fly(pg, 6);
      react('mixture', !a.run && a.thrust < 0 && a.vs < -500, 'idle cut-off: the engine stops, the propeller windmills and drags, the aircraft sinks', `running ${a.run}, ${r1(a.rpm, 1)} RPM, ${r1(a.thrust, 1)} N, ${r1(a.vs, 1)} fpm after 6 s`);
      await act(pg, 'mixture', { g: 'set', v: 1 }); const f = await fly(pg, 6);
      react('mixture', f.run && f.thrust > 300, 'rich again: the windmilling engine starts', `running ${f.run}, ${r1(f.rpm, 1)} RPM after 6 s`);
    },
    async ignition(pg) {
      const c = await alone(pg, 5);
      for (const m of ['L', 'R']) { await begin(pg); await act(pg, 'ignition', { g: 'set', v: m }); const a = await fly(pg, 5); react('ignition', a.run && a.rpm < c.rpm - 15 && a.rpm > c.rpm - 200, `one magneto (${m}): the engine goes on with a small drop`, `${r1(c.rpm)} → ${r1(a.rpm)} RPM`); }
      await begin(pg); await act(pg, 'ignition', { g: 'set', v: 'OFF' }); const a = await fly(pg, 6);
      react('ignition', !a.run && a.thrust < 0 && a.vs < -500, 'OFF: the engine stops, the aircraft sinks', `running ${a.run}, ${r1(a.vs, 1)} fpm after 6 s`);
    },
    async fuel_shutoff(pg) {
      await begin(pg); await act(pg, 'fuel_shutoff', { g: 'set', v: 'OFF' }); const a = await fly(pg, 3); let t = 3, x = a; while (x.run && t < 60) { x = await fly(pg, 1); t++; }
      const d = await fly(pg, 5);
      react('fuel_shutoff', a.run && !x.run && t < 60 && d.vs < -200, 'closed: the engine runs on the fuel left in the line, then stops and the aircraft sinks', `running after 3 s, stopped after ${t} s, ${r1(d.vs, 1)} fpm 5 s later`);
      await act(pg, 'fuel_shutoff', { g: 'set', v: 'ON' }); const f = await fly(pg, 10);
      react('fuel_shutoff', f.run && f.thrust > 300, 'open again: the windmilling engine starts', `running ${f.run}, ${r1(f.rpm, 1)} RPM after 10 s`);
    },
    async fuel_selector(pg) {
      for (const [v, k, o] of [['LEFT', 'l', 'r'], ['RIGHT', 'r', 'l']]) { const s = await begin(pg); await act(pg, 'fuel_selector', { g: 'set', v }); const a = await fly(pg, 60); react('fuel_selector', a.run && s[k] - a[k] > 0.05 && Math.abs(s[o] - a[o]) < 1e-6, `${v}: only that tank empties, the engine runs on`, `${v} −${r1(s[k] - a[k], 1000)} gal, the other −${r1(s[o] - a[o], 1000)} in 60 s`); }
    },
    async flaps(pg) {
      const c = await alone(pg, 8); await begin(pg); await act(pg, 'flaps', { g: 'set', v: 10 }); const a = await fly(pg, 8);
      react('flaps', a.flaps === 10 && a.alt > c.alt + 40 && a.kias < c.kias - 8, '10 degrees: the aircraft balloons and slows', `${r1(c.alt, 1)} → ${r1(a.alt, 1)} ft, ${r1(c.kias)} → ${r1(a.kias)} KIAS after 8 s`);
    },
    async trim(pg) {
      const c = await alone(pg, 4);
      for (const [n, s, w] of [[3, 1, 'nose up'], [-3, -1, 'nose down']]) { await begin(pg); await act(pg, 'trim', { g: 'turn', n }); const a = await fly(pg, 4); react('trim', s * (a.pitch - c.pitch) > 1.5 && s * (a.vs - c.vs) > 200, `the wheel ${w}: the aircraft pitches ${s > 0 ? 'up and climbs' : 'down and descends'} hands off`, `pitch ${r1(c.pitch)} → ${r1(a.pitch)} deg, ${r1(a.vs, 1)} fpm after 4 s`); }
    },
    async met(pg) {
      const c = await alone(pg, 5);
      for (const id of ['met_trim_a', 'met_trim_b']) { const s = await begin(pg), v = id === 'met_trim_a' ? 'NOSE UP' : 'NOSE DN', k = v === 'NOSE UP' ? 1 : -1; const g = await act(pg, id, { g: 'met', v }); await fly(pg, 1); await g.release(); const a = await fly(pg, 4), z = await fly(pg, 1);
        react(id, k * (a.trim - s.trim) > 0.03 && Math.abs(z.trim - a.trim) < 1e-6 && k * (a.pitch - c.pitch) > 1.5, `both halves ${v} for a second: the wheel turns and stops when let go, the aircraft pitches ${k > 0 ? 'up' : 'down'}`, `trim ${r1(s.trim, 1000)} → ${r1(a.trim, 1000)}, pitch ${r1(c.pitch)} → ${r1(a.pitch)} deg`); }
    },
    async yoke(pg) {
      const c = await alone(pg, 1);
      await begin(pg); await act(pg, 'yoke', { g: 'pad', v: [0, 0.2] }); const a = await fly(pg, 1); await act(pg, 'yoke', { g: 'pad', v: null });
      await begin(pg); await act(pg, 'yoke', { g: 'pad', v: [0.5, 0] }); const q = await fly(pg, 1); await act(pg, 'yoke', { g: 'pad', v: null });
      react('yoke', a.pitch > c.pitch + 5 && q.roll > c.roll + 15, 'pulled the nose rises, turned right the aircraft rolls right', `pitch ${r1(c.pitch)} → ${r1(a.pitch)} deg, bank ${r1(q.roll)} deg after 1 s`);
    },
    async pedals(pg) {
      const c = await alone(pg, 1);
      await begin(pg); await act(pg, 'pedals', { g: 'pad', v: [0.6, 0] }); const a = await fly(pg, 1); await act(pg, 'pedals', { g: 'pad', v: null });
      react('pedals', a.hdg > c.hdg + 5 && a.slip < -0.5, 'right rudder: the nose yaws right and the ball goes left', `heading ${r1(c.hdg)} → ${r1(a.hdg)} deg, slip ${r1(a.slip)}`);
      const c5 = await alone(pg, 5); await begin(pg); const g = await act(pg, 'pedals', { g: 'foot', i: 0 }); const br = await swv(pg, 'ctl.pedals'), b5 = await fly(pg, 5); await g.release();
      react('pedals', br[1] === 1 && Math.abs(b5.kias - c5.kias) < 0.2 && Math.abs(b5.hdg - c5.hdg) < 1.5, 'the toe brake in the air changes nothing', `${r1(b5.kias, 100)} KIAS (${r1(c5.kias, 100)}), heading ${r1(b5.hdg)}`);
      const cg = await alone(pg, 3, { gnd: 1 });
      await begin(pg, { gnd: 1 }); const h = await act(pg, 'pedals', { g: 'foot', i: 0 }); const l = await fly(pg, 3); await h.release();
      react('pedals', l.gs < cg.gs - 2 && l.hdg < cg.hdg - 5 && !l.crashed, 'rolling on the runway the left toe brake slows the aircraft and swings it left', `${r1(cg.gs)} → ${r1(l.gs)} kt, heading ${r1(cg.hdg)} → ${r1(l.hdg)} deg after 3 s`);
      await begin(pg, { gnd: 1 }); await act(pg, 'pedals', { g: 'pad', v: [0, 0.95] }); const b2 = await fly(pg, 3); await act(pg, 'pedals', { g: 'pad', v: null });
      react('pedals', b2.gs < cg.gs - 6 && Math.abs(b2.hdg - cg.hdg) < 3 && !b2.crashed, 'both brakes slow it straight ahead', `${r1(cg.gs)} → ${r1(b2.gs)} kt after 3 s`);
    },
    async parking_brake(pg) {
      const c = await alone(pg, 5); await begin(pg); await act(pg, 'parking_brake', { g: 'set', v: 'SET' }); const a = await fly(pg, 5);
      react('parking_brake', Math.abs(a.kias - c.kias) < 0.2 && Math.abs(a.alt - c.alt) < 2, 'set in the air it changes nothing', `${r1(a.kias, 100)} KIAS (${r1(c.kias, 100)})`);
      const cg = await alone(pg, 3, { gnd: 1 }); await begin(pg, { gnd: 1 }); await act(pg, 'parking_brake', { g: 'set', v: 'SET' }); const g = await fly(pg, 3);
      react('parking_brake', g.gs < cg.gs - 6 && !g.crashed, 'set while rolling on the runway it brakes the wheels', `${r1(cg.gs)} → ${r1(g.gs)} kt after 3 s`);
    },
    async ap(pg) {
      const at = { roll: 4 }, c = await alone(pg, 10, { at }); await begin(pg, { at }); await act(pg, 'afcs_ap', TAP); const a = await fly(pg, 10);
      react('afcs_ap', a.on && Math.abs(a.roll) < 1 && Math.abs(c.roll) > 2, 'engaged in a small bank: the autopilot levels the wings', `bank ${r1(c.roll)} left alone, ${r1(a.roll)} deg with it`);
      await begin(pg); await act(pg, 'afcs_fd', TAP); const f = await fly(pg, 5), n = await alone(pg, 5);
      react('afcs_fd', !f.on && f.lat === 'ROL' && Math.abs(f.alt - n.alt) < 2, 'the flight director alone shows its bars and does not steer', `AP ${f.on}, ${f.lat}/${f.vert}, ${r1(f.alt, 1)} ft`);
    },
    async hdg(pg) {
      for (const [id, n, want] of [['hdg', -30, 60], ['pfd_hdg', 30, 120]]) { await begin(pg); await act(pg, 'afcs_ap', TAP); await act(pg, id, { g: 'push' }); await act(pg, id, { g: 'turn', n }); await act(pg, 'afcs_hdg_mode', TAP); const a = await fly(pg, 30);
        const good = a.on && a.lat === 'HDG' && Math.abs(a.hdg - want) < 2 && Math.abs(a.roll) < 2, x = `bug ${want}, heading ${r1(a.hdg)} deg, bank ${r1(a.roll)} after 30 s`;
        react(id, good, 'pushed the bug comes to the heading; turned, the autopilot in HDG follows it and rolls out on it', x); if (id === 'hdg') react('afcs_hdg_mode', good, 'HDG with the autopilot: turns to the bug and rolls out on it', x); }
    },
    async ap_disc(pg) {
      await begin(pg); await act(pg, 'afcs_ap', TAP); await act(pg, 'hdg', { g: 'push' }); await act(pg, 'hdg', { g: 'turn', n: -30 }); await act(pg, 'afcs_hdg_mode', TAP); await fly(pg, 5);
      const g = await act(pg, 'ap_disc', { g: 'hold' }); await fly(pg, 0.3); await g.release(); const a = await fly(pg, 20);
      react('ap_disc', !a.on && Math.abs(a.hdg - 60) > 10, 'pressed in a turn: the autopilot lets go, the aircraft goes on turning past the bug', `AP ${a.on}, bug 60, heading ${r1(a.hdg)} deg, bank ${r1(a.roll)} after 20 s`);
    },
    async alt(pg) {
      await begin(pg); await act(pg, 'afcs_ap', TAP); await act(pg, 'afcs_alt', TAP); await act(pg, 'flaps', { g: 'set', v: 10 }); const a = await fly(pg, 10);
      react('afcs_alt', a.on && a.vert === 'ALT' && Math.abs(a.alt - 3000) < 40, 'ALT holds the height while the flaps go down (left alone the aircraft balloons)', `${r1(a.alt, 1)} ft after 10 s`);
    },
    async vs(pg) {
      await begin(pg); for (const [id, n] of [['alt_sel_outer', 4], ['alt_sel', -5]]) await act(pg, id, { g: 'turn', n });
      await act(pg, 'afcs_ap', TAP); await act(pg, 'afcs_vs', TAP); for (let i = 0; i < 5; i++) await act(pg, 'afcs_up', TAP);
      const a = await fly(pg, 30), z = await fly(pg, 100);
      react('afcs_vs', a.vert === 'VS' && Math.abs(a.vs - 500) < 80, 'VS with UP five times: climbs at 500 ft a minute', `${r1(a.vs, 1)} fpm after 30 s`);
      react('afcs_up', a.vs > 400, 'UP in VS raises the climb a hundred feet a minute a press', `${r1(a.vs, 1)} fpm`);
      for (const id of ['alt_sel', 'alt_sel_outer']) react(id, z.vert === 'ALT' && Math.abs(z.alt - 3500) < 20, 'the selected altitude is captured and held', `3500 selected, ${r1(z.alt, 1)} ft in ${z.vert}`);
      await begin(pg); for (const [id, n] of [['pfd_alt_sel_outer', 3], ['pfd_alt_sel', -3]]) await act(pg, id, { g: 'turn', n });
      await act(pg, 'afcs_ap', TAP); await act(pg, 'afcs_vs', TAP); for (let i = 0; i < 5; i++) await act(pg, 'afcs_dn', TAP);
      const d = await fly(pg, 20), e = await fly(pg, 60);
      react('afcs_dn', d.vert === 'VS' && Math.abs(d.vs + 500) < 80, 'DN five times in VS: descends at 500 ft a minute', `${r1(d.vs, 1)} fpm after 20 s`);
      for (const id of ['pfd_alt_sel', 'pfd_alt_sel_outer']) react(id, e.vert === 'ALT' && Math.abs(e.alt - 2700) < 20, 'the selected altitude is captured and held', `2700 selected, ${r1(e.alt, 1)} ft in ${e.vert}`);
    },
    async flc(pg) {
      await begin(pg); await act(pg, 'alt_sel_outer', { g: 'turn', n: 6 }); await act(pg, 'afcs_ap', TAP); await act(pg, 'afcs_flc', TAP); for (let i = 0; i < 15; i++) await act(pg, 'afcs_up', TAP);
      const ref = await ev(pg, () => window.__flight.sys.out.ap.flc_ref); await act(pg, 'throttle', { g: 'set', v: 1 }); const a = await fly(pg, 50);
      react('afcs_flc', a.vert === 'FLC' && Math.abs(a.kias - ref) < 3 && a.vs > 300, 'FLC with full power: climbs at the airspeed it holds', `reference ${ref}, ${r1(a.kias)} KIAS, ${r1(a.vs, 1)} fpm after 50 s`);
    },
    async nav(pg) {
      await begin(pg); await cdi(pg, 'NAV2'); await act(pg, 'crs', { g: 'push' }); await act(pg, 'afcs_ap', TAP); await act(pg, 'afcs_nav', TAP); const a = await fly(pg, 60);
      const brg = (Math.atan2(2600 - a.x, -(-7400 - a.z)) * 180 / Math.PI + 360) % 360;
      react('afcs_nav', a.on && a.lat === 'VOR' && Math.abs(((a.hdg - brg + 540) % 360) - 180) < 15, 'NAV on the VOR: turns and flies to the station along the course', `heading ${r1(a.hdg)}, the station bears ${r1(brg)} deg after 60 s`);
      react('crs', a.lat === 'VOR' && Math.abs(((a.hdg - brg + 540) % 360) - 180) < 15, 'the course knob pushed sets the course to the station, and NAV flies it', `heading ${r1(a.hdg)}, station ${r1(brg)} deg`);
    },
    async apr(pg) {
      await begin(pg, { fin: 1, at: { z_m: 120 } }); await cdi(pg, 'NAV1'); await act(pg, 'afcs_ap', TAP); await act(pg, 'afcs_apr', TAP); const a = await fly(pg, 60);
      const gp = (await ev(pg, () => window.__sim.state().msl_ft)) - 600, tan = gp * 0.3048 / (a.x - 762 + 305);
      react('afcs_apr', a.on && a.lat === 'LOC' && a.vert === 'GS' && Math.abs(a.z) < 10 && Math.abs(Math.atan(tan) * 180 / Math.PI - 3) < 0.4, 'APR on the ILS, 120 m to the side: joins the localizer and flies down the glide slope', `${r1(a.z)} m off the centreline, path ${r1(Math.atan(tan) * 180 / Math.PI, 100)} deg, ${r1(a.vs, 1)} fpm after 60 s`);
    },
    async bc(pg) {
      await begin(pg, { at: { x_m: -9000, z_m: 150 } }); await cdi(pg, 'NAV1'); await act(pg, 'afcs_ap', TAP); await act(pg, 'afcs_bc', TAP); const a = await fly(pg, 60);
      react('afcs_bc', a.on && a.lat === 'BC' && Math.abs(a.z) < 15 && Math.abs(a.hdg - 90) < 3, 'BC from the other side, 150 m off: joins and tracks the back course', `${r1(a.z)} m off the centreline, heading ${r1(a.hdg)} after 60 s`);
    },
    async vnv(pg) {
      await begin(pg, { at: { x_m: 14800 }, setup: (s, env) => { const n = s.av.gdu.nav, p = [env.x_m, env.z_m]; n.fpl.insert(0, 'XKAMR', { pos: p }); n.fpl.setAlt(0, 2500, 'AT'); n.fpl.directTo('XKAMR', p); } });
      for (const id of ['afcs_ap', 'afcs_alt', 'afcs_nav', 'afcs_vnv']) await act(pg, id, TAP);
      const a = await fly(pg, 45), z = await fly(pg, 60);
      react('afcs_vnv', a.vert === 'VPTH' && a.vs < -400 && z.vert === 'ALT' && Math.abs(z.alt - 2500) < 25, 'VNV with a height on the next waypoint: descends on the profile and levels there', `${a.vert} ${r1(a.vs, 1)} fpm, then ${r1(z.alt, 1)} ft in ${z.vert} (2500 asked)`);
    },
    async ga(pg) {
      await begin(pg); await act(pg, 'afcs_ap', TAP); await act(pg, 'afcs_alt', TAP); await act(pg, 'ga', TAP); const a = await fly(pg, 1);
      await act(pg, 'throttle', { g: 'set', v: 1 }); await act(pg, 'afcs_ap', TAP); const z = await fly(pg, 12);
      react('ga', !a.on && a.lat === 'GA' && a.vert === 'GA' && z.on && z.pitch > 5 && z.vs > 500, 'go-around: the autopilot lets go and the bars ask for the climb; engaged again with full power it flies it', `${a.lat}/${a.vert} AP ${a.on}; then pitch ${r1(z.pitch)} deg, ${r1(z.vs, 1)} fpm`);
    },
    async alt_static(pg) {
      const c = await alone(pg, 5); await begin(pg); await act(pg, 'alt_static', { g: 'set', v: 'ON' }); const a = await fly(pg, 5);
      react('alt_static', a.kias - c.kias > 0.5 && a.alt - c.alt > 3 && Math.abs(a.msl - c.msl) < 1, 'pulled: the airspeed and the altimeter read a little high, the aircraft itself does not move', `${r1(c.kias)} → ${r1(a.kias)} KIAS, ${r1(c.alt, 1)} → ${r1(a.alt, 1)} ft shown, ${r1(a.msl - c.msl, 10)} ft real`);
    },
    async pitot_heat(pg) {
      const q = () => ev(pg, () => window.__flight.sys.out.elec.loadA);
      const c = await alone(pg, 5); await begin(pg); const l0 = await q(); await act(pg, 'pitot_heat', { g: 'set', v: 'ON' }); const a = await fly(pg, 5), l1 = await q();
      react('pitot_heat', l1 - l0 > 3 && Math.abs(a.kias - c.kias) < 0.2, 'on: its current is on the bus; no ice in this model, so the airspeed does not change', `load ${r1(l0)} → ${r1(l1)} A, ${r1(a.kias)} KIAS`);
    },
    async power(pg) {
      const shot = async () => ({ pfd: r1(await bright(pg, 'pfd'), 100), mfd: r1(await bright(pg, 'mfd'), 100) });
      await begin(pg); const on = await shot();
      const c = await alone(pg, 3); await begin(pg); await act(pg, 'afcs_ap', TAP); await act(pg, 'master_alt', { g: 'set', v: 'OFF' }); await act(pg, 'master_bat', { g: 'set', v: 'OFF' }); const a = await fly(pg, 3), m = await shot();
      react('master_bat', on.mfd > 0.2 && m.mfd < 0.02 && m.pfd > 0.2 && !a.on && a.run && Math.abs(a.rpm - c.rpm) < 5, 'both masters off: the MFD goes dark, the autopilot lets go, the PFD lives on the standby battery and the engine runs on its magnetos', `PFD ${on.pfd} → ${m.pfd}, MFD ${on.mfd} → ${m.mfd}, AP ${a.on}, ${r1(a.rpm, 1)} RPM`);
      await act(pg, 'stby_batt', { g: 'set', v: 'OFF' }); await fly(pg, 1); const n = await shot();
      react('stby_batt', m.pfd > 0.2 && n.pfd < 0.02, 'then the standby battery off: the PFD goes dark too', `PFD ${m.pfd} → ${n.pfd}`);
      await begin(pg); await act(pg, 'master_alt', { g: 'set', v: 'OFF' }); const s0 = await ev(pg, () => window.__flight.sys.out.elec.battSoc), v0 = await ev(pg, () => window.__flight.sys.out.elec.mainV); await fly(pg, 60); const el = await ev(pg, () => window.__flight.sys.out.elec), ann = await ev(pg, () => window.__flight.sys.out.annun.map((x) => x.id || x.text || x));
      react('master_alt', el.battSoc < s0 && el.mainV < 26 && ann.length > 0, 'the alternator half off: the battery feeds the bus and runs down, the panel warns', `${r1(v0)} → ${r1(el.mainV)} V, charge ${r1(s0, 1000)} → ${r1(el.battSoc, 1000)} in 60 s, ${JSON.stringify(ann)}`);
      for (const [id, off] of [['avn_bus2', 'OFF'], ['cb_avn2_mfd', 'OUT'], ['cb_bus2_avn2', 'OUT']]) { await begin(pg); await act(pg, id, { g: 'set', v: off }); await fly(pg, 1); const q = await shot(); react(id, q.mfd < 0.02 && q.pfd > 0.2, `${off}: the MFD goes dark, the PFD stays`, `PFD ${q.pfd}, MFD ${q.mfd}`); }
      for (const [x, y] of [['cb_ess_pfd', 'cb_avn1_pfd'], ['cb_avn1_pfd', 'cb_ess_pfd']]) { await begin(pg); await act(pg, x, { g: 'set', v: 'OUT' }); await fly(pg, 1); const q = await shot(); await act(pg, y, { g: 'set', v: 'OUT' }); await fly(pg, 1); const z = await shot();
        react(x, q.pfd > 0.2 && z.pfd < 0.02, 'pulled alone the PFD lives on its second feed; with both out it goes dark', `PFD ${q.pfd} then ${z.pfd}`); }
      for (const id of ['avn_bus1', 'cb_bus1_avn1']) { await begin(pg); await act(pg, id, { g: 'set', v: id === 'avn_bus1' ? 'OFF' : 'OUT' }); await act(pg, 'cb_ess_pfd', { g: 'set', v: 'OUT' }); await fly(pg, 1); const q = await shot(); react(id, q.pfd < 0.02 && q.mfd > 0.2, 'off with the essential PFD breaker out: the PFD goes dark, the MFD stays', `PFD ${q.pfd}, MFD ${q.mfd}`); }
      await begin(pg, { at: { roll: 4 } }); const w = await alone(pg, 10, { at: { roll: 4 } }); await begin(pg, { at: { roll: 4 } }); await act(pg, 'afcs_ap', TAP); await act(pg, 'cb_avn2_autopilot', { g: 'set', v: 'OUT' }); const p = await fly(pg, 10);
      react('cb_avn2_autopilot', !p.on && Math.abs(p.roll) > 2 && Math.abs(p.roll - w.roll) < 3, 'pulled with the autopilot on: it lets go and the bank stays', `AP ${p.on}, bank ${r1(p.roll)} deg (left alone ${r1(w.roll)})`);
      await begin(pg); await act(pg, 'cb_bus1_flaps', { g: 'set', v: 'OUT' }); await act(pg, 'flaps', { g: 'set', v: 10 }); const fl = await fly(pg, 5);
      react('cb_bus1_flaps', fl.flaps === 0, 'pulled: the flap lever moves nothing', `lever 10, flaps ${fl.flaps} deg after 5 s`);
    },
    async cws(pg) {
      // CWS held on its own button of the wheel while the yoke is pulled with the keyboard (live: the keys act in the frames)
      // the key's own button: at a view of the bar, else after the zoom of its sheet («كبّر مفاتيح المقود»)
      const own = async () => {
        const t = await findTarget(pg, byId.get('cws'), { prefer: true });
        if (t && t.kind !== 'one') { await click(pg, t); await until(pg, () => !!document.querySelector('.fl-sheet'), null, 1500); await throughChooser(pg, byId.get('cws')); const z = await at(pg, '.fl-sheet [data-zoom-ids~="cws"]'); if (z) { await click(pg, z); await until(pg, () => !window.__flight.rig.moving, null, 5000); await pg.waitForTimeout(150); } await closeAll(pg); }
        return (await targets(pg, 'cws')).find((x) => x.kind === 'one') || null;
      };
      const run = async (hold) => {
        await begin(pg); await act(pg, 'afcs_ap', TAP); await closeAll(pg); if (hold) { const q = await own(); if (!q) return null; await down(pg, q); }
        await pg.keyboard.down('ArrowDown'); await live(pg, 0.3); await pg.keyboard.up('ArrowDown'); await live(pg, 0.8);   // a short pull: inside the autopilot's pitch limits
        const p = await look(pg); if (hold) await up(pg); const z = await fly(pg, 6), stuck = await ev(pg, () => !!window.__flight.sys.out.ap.cws); return { p, z, stuck };
      };
      const h = await run(true), n = await run(false);
      react('cws', !!h && !h.stuck && h.p.on && h.z.on && h.p.pitch > 3 && Math.abs(h.z.pitch - h.p.pitch) < 2.5 && Math.abs(n.z.pitch - n.p.pitch) > 0 && n.z.pitch < h.z.pitch - 1.5, 'held: the pilot flies by hand, let go the autopilot holds the new attitude (without it the autopilot comes back to the old one)', h ? `pitch ${r1(h.p.pitch)} → ${r1(h.z.pitch)} deg 6 s later; without CWS ${r1(n.p.pitch)} → ${r1(n.z.pitch)}${h.stuck ? '; the key is still down after the finger lifted' : ''}` : 'no own button');
    },
  };
  const cdi = async (pg, src) => { for (let i = 0; i < 4; i++) { if ((await ev(pg, () => window.__flight.sys.out.av.pfd.cdi.source)) === src) return; await act(pg, 'softkey_6', TAP); await fly(pg, 0.1); } throw new Error(`the CDI key never reached ${src}`); };
  const reactB = async () => {
    if (!(runs('react') && !IDS)) return;
    const pg = await deskPage(), only = process.env.AIR_CASES ? process.env.AIR_CASES.split(',') : null;
    // the other two starts: rolling on runway 27 at 40 kt with the parking brake off, and three miles out on final
    await ev(pg, () => { const s = window.__sim; s.pause(); s.teleport('cruise_3000'); s.teleport('rwy_27'); s.input({ park: 'OFF' }); s.setState({ kias: 40, onGround: true }); s.step(12); window.__gnd = s.serialize(); s.teleport('final_3nm_27'); s.step(120); window.__fin = s.serialize(); });
    for (const [n, f] of Object.entries(CASES)) { if (only && !only.includes(n)) continue; try { await f(pg); } catch (e) { ok(false, `react ${n}: ${e.message.split('\n')[0]}`); if (pg._pad) { await up(pg); pg._pad = false; } } await closeAll(pg); }
    ok(!pg._errs.length, `react: no console or page error ${pg._errs.splice(0).join(' | ')}`);
  };
  // ================================================================ new: the panel 2023+ (its own rows, the rows whose systems differ
  // there: the electronic standby instrument's own battery and feeds, and one row of every cluster of the panel)
  const NEW_POWER = ['master_bat', 'stby_batt', 'cb_ess_stby_batt', 'cb_ess_stby_ind_lts', 'baro', 'dim_panel'];
  const firsts = (rows, key) => { const seen = new Set(), out = []; for (const c of rows) { const k = key(c); if (!seen.has(k)) { seen.add(k); out.push(c); } } return out; };
  const cluster = (c) => `${c.camera}/${c.group || '-'}`;
  const newB = async () => {
    if (!(runs('new'))) return;
    const pick = new Set([...OPER.filter((c) => c.variant === NEW), ...NEW_POWER.map((id) => byId.get(id)), ...firsts(inVar(NEW), cluster)]);
    const pg = await open(DESK, NEW);
    await runRows([pg], `${NEW} 1280x800`, inVar(NEW).filter((c) => pick.has(c)), { max: 8 });
    await pg.context().close();
  };

  // ================================================================ phone: 844x390 with touch, one row of each cluster and of each kind
  const phoneB = async () => {
    if (!(runs('phone'))) return;
    const pg = await open(PHONE, OLD);
    // a sheet opens with its buttons where they stay: the view buttons give way in the same frame, not one frame later (under the finger)
    await ev(pg, () => { window.__sim.resume(); window.__tops = []; new MutationObserver((_, o) => {
      const top = () => { const e = document.querySelector('.fl-sheet .fl-sec[data-id="flaps"] .fl-pos .fl-big'); return e ? Math.round(e.getBoundingClientRect().top) : null; };
      if (top() === null) return;
      o.disconnect(); let n = 0; const f = () => { window.__tops.push(top()); if (++n < 5) requestAnimationFrame(f); }; f();
    }).observe(document.querySelector('.fl-dock'), { childList: true, subtree: true }); });
    await openIn(pg, byId.get('flaps')); await until(pg, () => window.__tops.length === 5, null, 10000);
    const tops = await ev(pg, () => window.__tops); await pause(pg); await closeAll(pg);
    ok(tops.length === 5 && tops.every((y) => y !== null && Math.abs(y - tops[0]) < 1), `phone: a sheet opens with its buttons where they stay (top over the first five frames: ${tops.join(', ')} px)`);
    await runRows([pg], `${OLD} 844x390 touch`, firsts(inVar(OLD), (c) => `${cluster(c)}/${kindOf(c)}`), { max: 6 });
    await pg.context().close();
  };

  // ================================================================ lights: the switches seen from outside, at night
  const lightsB = async () => {
    if (!(runs('lights') && !IDS)) return;
    const pg = await open(DESK, OLD, { time: 'night' });
    const LAMP = { nav_lights: ['nav_l', 'nav_r', 'tail'], beacon: ['beacon'], strobe: ['strobe'], land: ['land'], taxi: ['taxi'] };
    // the lamps of the outside model now: lit or not, and the brightest pixel within 9 px of where each one is on the screen
    const lamps = () => ev(pg, () => {
      const F = window.__flight, f = F.flight, v = f.view, cv = F.renderer.domElement; F.render();
      const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, 0, 0);
      const [x, y, z, w] = v.quat, o = f.world.origin, H = c.height, W = c.width, k = H / 2 / Math.tan(v.fov * Math.PI / 360);
      return f.exterior.lampWorld().map((l) => {
        const d = l.w.map((q, i) => q + o[i] - v.eye[i]), qx = -x, qy = -y, qz = -z;   // into the camera
        const tx = 2 * (qy * d[2] - qz * d[1]), ty = 2 * (qz * d[0] - qx * d[2]), tz = 2 * (qx * d[1] - qy * d[0]);
        const p = [d[0] + w * tx + qy * tz - qz * ty, d[1] + w * ty + qz * tx - qx * tz, d[2] + w * tz + qx * ty - qy * tx];
        const sx = Math.round(W / 2 + k * p[0] / -p[2]), sy = Math.round(H / 2 - k * p[1] / -p[2]); let lum = -1;
        if (p[2] < 0 && sx > 9 && sy > 9 && sx < W - 9 && sy < H - 9) { const a = g.getImageData(sx - 9, sy - 9, 19, 19).data; for (let i = 0; i < a.length; i += 4) lum = Math.max(lum, a[i] + a[i + 1] + a[i + 2]); }
        return { lamp: l.lamp, on: l.on, lum };
      });
    });
    const outside = async (front) => {
      if ((await ev(pg, () => window.__flight.flight.view.mode)) !== 'chase') { await pg.click('[data-cam]'); await until(pg, () => window.__flight.flight.view.mode === 'chase' && window.__flight.flight.view.tween == null && !!window.__flight.flight.exterior, null, 20000); }
      await ev(pg, () => window.__flight.flight.extcam.resetLook({ instant: true }));
      if (front) for (let i = 0; i < 2; i++) { await pg.mouse.move(640 - 180, 260); await pg.mouse.down(); await pg.mouse.move(640, 262, { steps: 4 }); await pg.mouse.move(640 - 180 + 90 / DRAG, 262, { steps: 4 }); await pg.mouse.up(); }
      await pg.waitForTimeout(150);
    };
    const DRAG = Number(/DRAG_DEG_PX = ([\d.]+)/.exec(fs.readFileSync(path.join(ROOT, 'site/v2/flight/extcam.js'), 'utf8'))[1]);
    // over two seconds of flight, at 0.05 s a look: which lamps were seen lit, and the brightest each one got on the screen
    const watch = async (front, n = 44) => { await outside(front); const best = {}; for (let i = 0; i < n; i++) { await ev(pg, () => window.__sim.step(6)); for (const l of await lamps()) { const q = best[l.lamp] = best[l.lamp] || { on: false, lum: -1 }; q.on = q.on || l.on; if (l.lum > q.lum) q.lum = l.lum; } } return best; };
    const OFF = (s) => { for (const id of Object.keys(LAMP)) s.set(id, 'OFF'); };
    await begin(pg, { setup: OFF });
    const dark = { false: await watch(false), true: await watch(true, 3) };
    ok(Object.values(dark.false).every((l) => !l.on), `night, every light switch off: the seven lamps outside are dark (${J1(dark.false)})`);
    const tail = path.join(SHOTS, 'air-night-lights.png');
    for (const [id, ls] of Object.entries(LAMP)) {
      await begin(pg, { setup: OFF }); await view(pg, { preset: 'switches', part: 0 }).catch(() => {});
      await act(pg, id, { g: 'set', v: 'ON' }); await closeAll(pg);
      const front = id === 'land' || id === 'taxi', w = await watch(front), d = dark[front];
      const seen = ls.filter((l) => w[l].on && w[l].lum > d[l].lum + 60), stray = Object.keys(w).filter((l) => !ls.includes(l) && w[l].on);
      react(id, ls.every((l) => w[l].on) && seen.length >= 1 && !stray.length, `on at night: seen lit from outside${front ? ' in front' : ''}, and only that light`, `${ls.map((l) => `${l} ${d[l].lum} → ${w[l].lum}`).join(', ')}${stray.length ? ' stray ' + stray : ''}`);
      if (id === 'nav_lights') await pg.screenshot({ path: tail });
    }
    ok(!pg._errs.length && !pg._far.length, `lights: no error, no request to another host ${pg._errs.splice(0).join(' | ')}`);
    await pg.context().close();
  };

  // two pages at a time (four cores: check.sh gives this test the machine): the desktop page's checks, and the other pages' ones
  await Promise.all([(async () => { await liveB(); await reactB(); })(), (async () => { await newB(); await phoneB(); await lightsB(); })()]);
  if (desk) { ok(!desk._far.length, `2017-2022: no request to another host ${desk._far.slice(0, 3).join(' ')}`); await desk.context().close(); }

  // ================================================================ the file of the results (docs/cockpit-controls-table.md reads it)
  await b.close(); srv.close();
  if (!PART) {
    const controls = {};
    for (const id of OPER.map((c) => c.id).sort()) {
      const runsOf = RES[id] || [], re = REACT[id] || [], first = runsOf[0];
      const good = runsOf.length > 0 && runsOf.every((r) => r.ok) && re.every((r) => r.ok);
      const row = { variants: runsOf.map((r) => r.tag), ok: good, how: first ? first.hows.join('; ') : 'not operated' };   // the way it was reached is in the log: it depends on the view left open
      if (re.length) row.aircraft = [...new Set(re.map((r) => r.text))];
      if (!good) row.why = noNums([...runsOf.filter((r) => !r.ok).map((r) => `${r.tag}: ${r.why}`), ...re.filter((r) => !r.ok).map((r) => `the aircraft: ${r.text}`)].join(' ;; ') || 'not operated');
      controls[id] = row;
    }
    const text = JSON.stringify({ about: 'Every operable control of data/cockpit-controls.json operated with real taps and drags on /c172/flight/ while the aircraft flies on the 6-DOF model (tests/flight_controls_air_test.js --write, decisions ق190 to ق194). variants = the panel and the screen it was operated on; how = what it did (judged by tools/flight/controls_expect.mjs); aircraft = what the aircraft itself did some seconds later. Generated: do not edit.', controls }, null, 1) + '\n';
    const bad = Object.keys(controls).filter((id) => !controls[id].ok);
    ok(!bad.length, `${Object.keys(controls).length - bad.length} of ${Object.keys(controls).length} operable controls work in flight ${bad.join(' ')}`);
    if (WRITE) { fs.writeFileSync(OUT, text); console.log(`${path.relative(ROOT, OUT)} written`); }
    else ok(fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text, `${path.relative(ROOT, OUT)} is what this run found (else: --write)`);
    if (!WRITE) fs.writeFileSync(path.join(SHOTS, 'controls-air-check.json'), text);
  }
  if (late.length) console.log(`note: a press reached the systems after more than 2.5 s (a slow machine): ${late.join(', ')}`);
  if (moved.length) console.log(`note: aimed a second time, the sheet had moved under the tap: ${moved.join(', ')}`);
  console.log(`FLIGHT CONTROLS IN THE AIR ${fails.length ? 'FAILED' : 'OK'}: ${oks.length} ok, ${fails.length} failed, ${secs()}`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
