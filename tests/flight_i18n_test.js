// The live cockpit in English and in Arabic (site/v2/flight/i18n.js; docs/cockpit-unify-contract.md §2 `lang`) in Chromium (SwiftShader):
//   - words, fly, lists 1180x820: the scene opened in Arabic, English by __ck.lang("en"): no Arabic text and no Arabic label is left in «استكشاف» (the
//     drawer, a switch's card, every control's and hotspot's card, a knob's, a slider's, a lever's and the keys' sheets, the quiz, the
//     simulation, the failures), the checklist, «طيران» (the messages of the flight, the settings, the radio, the walk-around, the crash),
//     the lists over the scene (scenarios, missions, each briefing, the logbook) and a mission's own screen and debrief; .fl-app is
//     dir="ltr" lang="en", the stage stays ltr; back in Arabic the page's HTML is the same as before, character by character
//   - line: a text the server sends without its English stays Arabic, lang="ar" dir="rtl", and only then the drawer says so, once
//   - look 390x844, 844x390, 1180x820, 1440x900: nothing of the page is wider than the screen, the bar's buttons are inside it and at
//     least 44 px, the dock floats where it does in Arabic, the open drawer and the scene do not overlap
//   - alone: the page alone reads the app's stored language; its start page and lists are English then, a visitor's locks too
//   - cost: the observer's own time in five seconds of the takeoff run, per frame drawn, under 1 ms
// Stubs: /api/auth/me, /api/progress, /api/cockpit/1 (tests/lib/flight_stubs.cjs: placeholder texts, never the subscriber's).
// usage: node tests/flight_i18n_test.js  (FLIGHT_SITE=<dist/site>, FLIGHT_SHOTS=<dir>, I18N_ONLY=words,fly,lists,line,look,alone,cost)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const { SOLO, PAID_ME, go, mode } = require('./lib/ck_page.cjs'), { placeholderModes } = require('./lib/flight_stubs.cjs');

const ROOT = path.dirname(__dirname), SITE = path.resolve(process.env.FLIGHT_SITE || path.join(ROOT, 'dist/site'));
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const ONLY = (process.env.I18N_ONLY || '').split(',').filter(Boolean), runs = (b) => !ONLY.length || ONLY.includes(b);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const oks = [], fails = [];
const ok = (c, m) => { (c ? oks : fails).push(m); console.log(c ? 'ok  ' : 'FAIL', m); };
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

  // the subscriber's answer in words of no meaning, each with its English
  const MODES = await placeholderModes(ROOT);
  MODES.checklist = [0, 1, 2].map((i) => ({ panels: ['nxi', '172np'], hotspots: [['bat_alt'], ['magnetos'], ['avionics']][i], phase_ar: 'مرحلة تجريبية', phase_en: 'Placeholder phase', step_ar: `خطوة تجريبية ${i}، ثم انتظر`, step_en: `Placeholder step ${i}, then wait` }));
  Object.assign(MODES, { sim_intro_ar: 'مقدمة المحاكاة التجريبية', sim_intro_en: 'Placeholder simulation intro', sim_realign_ar: 'ضبط تجريبي', sim_realign_en: 'Placeholder realign', fail_intro_ar: 'مقدمة الأعطال التجريبية', fail_intro_en: 'Placeholder failures intro',
    failures: Object.fromEntries(['alt_static', 'vac', 'backup'].map((k) => [k, { effect_ar: `أثر تجريبي ${k}`, effect_en: `Placeholder effect ${k}` }])) });

  // every mission with a grade, so every one is open
  const SEED = { lessons: {}, parts: [], badges: [], days: [], flight: { v: 1, missions: Object.fromEntries(J('data/missions.json').missions.map((m) => [m.id, { best: 'C', points: 70, n: 1, hobbs_h: 0, air_h: 0, landings: 0 }])), total: { n: 13, hobbs_h: 1.5, air_h: 1, landings: 2 }, last: [] } };

  async function open(w, h, { touch = false, modes = MODES, seed = {}, init = null, motion = 'reduce', me = PAID_ME } = {}) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1, reducedMotion: motion });
    const pg = await ctx.newPage(); pg._errs = []; pg._tag = `${w}x${h}`;
    pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    const json = (body) => (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    await pg.route('**/api/auth/me', json(me)); await pg.route('**/api/progress', json({ lessons: {}, parts: [], badges: [], days: [] })); await pg.route('**/api/cockpit/1', json({ modes, facts: {} }));
    await pg.addInitScript((kv) => { for (const [k, v] of Object.entries(kv)) try { if (localStorage.getItem(k) === null) localStorage.setItem(k, v); } catch {} }, seed);
    await pg.addInitScript(LEFT);
    if (init) await pg.addInitScript(init);
    await pg.goto(U + SOLO);
    await pg.waitForFunction((paid) => window.__ck && window.__flight && (window.__flight.paid || !paid), me === PAID_ME, { timeout: 30000 });
    return pg;
  }
  // every Arabic text and label of the page that is not left alone on purpose: [text]
  const LEFT = `window.__left = (where) => {
    const AR = /[\\u0620-\\u065f\\u066e-\\u06d3]/, out = [], LEAVE = '.fl-perf,.fl-log-who,.fl-radio-ar,script,style';
    for (const top of where ? document.querySelectorAll(where) : [document.querySelector('main'), document.querySelector('.fl-app')]) {
      if (!top) continue;
      for (const el of [top, ...top.querySelectorAll('*')]) {
        if (el.closest(LEAVE)) continue;
        for (const n of el.childNodes) if (n.nodeType === 3 && AR.test(n.data)) out.push((el.getAttribute('class') || el.tagName) + ': ' + n.data.trim());
        for (const k of ['aria-label', 'title', 'placeholder', 'aria-valuetext', 'alt']) { const v = el.getAttribute(k); if (v && AR.test(v)) out.push('@' + k + ': ' + v); }
      }
    }
    return [...new Set(out)];
  };
  // the marks between two pieces of a line («: », « · ») that Chromium draws from the right: the letters around them turned English after
  // they were laid out (i18n.js setText)
  window.__marks = () => { const out = [], r = document.createRange(), w = document.createTreeWalker(document.querySelector('.fl-app') || document.querySelector('main'), 4); let n;
    const x = (i) => { r.setStart(n, i); r.setEnd(n, i + 1); return r.getBoundingClientRect(); };
    while ((n = w.nextNode())) { if (n.data.length < 2 || n.data.length > 4 || /[A-Za-z0-9\\n]/.test(n.data) || n.parentElement.closest('svg,[data-only-ar]')) continue;
      const a = x(0), b = x(n.data.length - 1); if (a.width && b.width && Math.abs(a.top - b.top) < 2 && a.left > b.left) out.push(n.parentElement.textContent.trim().slice(0, 60)); }
    return out; };`;
  const left = (pg) => pg.evaluate(() => window.__left());
  const none = async (pg, what) => { await pg.waitForTimeout(60); const l = await left(pg), mk = await pg.evaluate(() => window.__marks()); if (mk.length) ok(false, `${pg._tag}: ${what}: marks drawn from the right ${JSON.stringify(mk.slice(0, 6))}`); ok(!l.length, `${pg._tag}: no Arabic left: ${what}${l.length ? ' ' + JSON.stringify(l.slice(0, 12)) + (l.length > 12 ? ` and ${l.length - 12} more` : '') : ''}`); return l; };
  const lang = (pg, l) => pg.evaluate((x) => window.__ck.lang(x), l);
  const shot = (pg, n) => pg.screenshot({ path: path.join(SHOTS, `i18n-${pg._tag}-${n}.png`) });
  const press = (pg, sel) => pg.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.offsetParent) || document.querySelector(q); if (!e) throw new Error('not there: ' + q); e.click(); }, sel);
  const drawer = (pg, on) => pg.evaluate((x) => window.__flight.drawer(x), on);
  const closed = async (pg) => { ok(!pg._errs.length, `${pg._tag}: no error in the console ${pg._errs.slice(0, 3).join(' | ')}`); await pg.context().close(); };

  // ---------------------------------------------------------------- the words
  if (runs('words')) {
    const pg = await open(1180, 820);
    await go(pg, { view: 'explore' }); await drawer(pg, true); await pg.evaluate(() => { window.__flight.state(); window.__sim.pause(); });
    await pg.waitForTimeout(600);
    const html = () => pg.evaluate(() => document.querySelector('.fl-app').outerHTML.replace(/<div class="fl-perf"[\s\S]*?<\/div>/, ''));
    const ar0 = await html();
    ok(await lang(pg) === 'ar' && /[\u0620-\u06d3]/.test(ar0), '1180x820: the cockpit opens in Arabic, and __ck.lang() says so');
    ok(await lang(pg, 'en') === 'en', '1180x820: __ck.lang("en") answers en');
    const d = await pg.evaluate(() => { const a = document.querySelector('.fl-app'); return { dir: a.dir, lang: a.lang, css: getComputedStyle(a).direction, stage: getComputedStyle(a.querySelector('.fl-stage')).direction, rtl: a.querySelectorAll('[dir="rtl"]').length, note: a.querySelectorAll('[data-ar-only-line]').length, edu: a.querySelector('[data-edu]').textContent }; });
    ok(d.dir === 'ltr' && d.lang === 'en' && d.css === 'ltr' && d.stage === 'ltr' && !d.rtl && !d.note && /education only/.test(d.edu), `1180x820: English: .fl-app ltr/en, the stage ltr, nothing rtl left, the notice in English, no line about Arabic ${JSON.stringify(d)}`);
    await none(pg, '«استكشاف», the drawer open');
    await shot(pg, 'explore-en');
    await lang(pg, 'ar');
    const ar1 = await html(); let at = 0; while (at < ar0.length && ar0[at] === ar1[at]) at++;
    ok(ar0 === ar1, `1180x820: back in Arabic the page is what it was, character by character${ar0 === ar1 ? '' : `: …${ar0.slice(Math.max(0, at - 60), at + 80)}… / …${ar1.slice(Math.max(0, at - 60), at + 80)}…`}`);
    await pg.evaluate(() => window.__sim.resume());
    await lang(pg, 'en');
    // cards
    await pg.evaluate(() => window.__flight.card('stby_batt')); await none(pg, 'a switch’s card'); await shot(pg, 'card-en');
    const ids = [...J('data/cockpit-controls.json').controls.map((c) => c.id), ...J('content/c172/cockpit.json').hotspots.map((h) => h.id)], bad = [];
    // in the page, one after another: the translator answers before the next task, so before the next frame
    const each = (list, sheets) => pg.evaluate(async ([l, sh]) => {
      const out = [], shut = () => { for (const x of document.querySelectorAll('.fl-dock [data-close]')) x.click(); }; let n = 0;
      for (const id of l) {
        try { if (!window.__flight.card(id)) continue; } catch { continue; }
        if (sh) { const e = document.querySelector('.fl-dock .fl-card [data-control]'); if (!e) { shut(); continue; } e.click(); }
        await new Promise((r) => setTimeout(r)); n++;
        const x = window.__left('.fl-dock'); if (x.length) out.push(id, ...x.slice(0, 3));
        shut();
      }
      return { out, n };
    }, [list, sheets]);
    let n = 0;
    for (const v of ['2023+', '2017-2022']) { await pg.evaluate((x) => window.__flight.variant(x), v); const r = await each(ids, false); n = Math.max(n, r.n); bad.push(...r.out); }
    ok(n > 150 && !bad.length, `1180x820: no Arabic in the card of ${n} controls and instruments, both panels ${JSON.stringify(bad.slice(0, 12))}`);
    const sh = await each(ids, true); ok(sh.n > 60 && !sh.out.length, `1180x820: no Arabic in the sheets of ${sh.n} controls ${JSON.stringify(sh.out.slice(0, 12))}`);
    // the sheets of the groups of buttons, from every view of the cockpit: the tiles' own labels too (review EN-3)
    const gr = await pg.evaluate(async () => {
      const out = [], seen = new Set(), F = window.__flight, frame = () => new Promise((r) => requestAnimationFrame(() => r())); let tiles = 0;
      for (const p of [...new Set([...document.querySelectorAll('.fl-presets [data-preset]')].map((x) => x.dataset.preset))]) {
        F.rig.setPreset(p, { instant: true }); for (let i = 0; i < 4; i++) await frame();
        for (const k of [...document.querySelectorAll('.fl-hit')].filter((x) => (x.dataset.ids || '').split(' ').length > 1).map((x) => x.dataset.ids)) {
          if (seen.has(k)) continue; seen.add(k);
          const e = [...document.querySelectorAll('.fl-hit')].find((x) => x.dataset.ids === k); if (!e) continue;
          e.click(); await new Promise((r) => setTimeout(r)); tiles += document.querySelectorAll('.fl-dock .fl-sheet button').length;
          const x = window.__left('.fl-dock'); if (x.length) out.push(p, ...x.slice(0, 3));
          for (const c of document.querySelectorAll('.fl-dock [data-close]')) c.click();
        }
      }
      F.rig.setPreset('eye', { instant: true }); return { out, n: seen.size, tiles };
    });
    ok(gr.n > 8 && gr.tiles > 60 && !gr.out.length, `1180x820: no Arabic in the ${gr.n} group sheets (${gr.tiles} buttons) ${JSON.stringify(gr.out.slice(0, 12))}`);
    // the drawer's modes
    await mode(pg, 'quiz'); await none(pg, 'the quiz');
    await pg.evaluate(() => { const h = window.__flight.hits(); const e = document.querySelector('.fl-hit'); void h; if (e) e.click(); }); await none(pg, 'the quiz answered');
    await mode(pg, 'sim'); await none(pg, 'the simulation'); await shot(pg, 'sim-en');
    await mode(pg, 'fail'); await none(pg, 'the failures');
    for (const f of ['vac', 'backup', 'alt_static']) await pg.evaluate((k) => { const e = document.querySelector(`.fl-modebox [data-f="${k}"]`); if (e) e.click(); }, f);
    await pg.waitForTimeout(300); await none(pg, 'the failures pressed');
    await mode(pg, 'check'); await none(pg, 'the checklist'); await shot(pg, 'check-en');
    await press(pg, '.fl-modebox [data-ck-next]'); await none(pg, 'the checklist’s next step');
    await closed(pg);
  }

  // ---------------------------------------------------------------- «طيران»: the messages, the settings, the radio, the walk-around, the crash
  if (runs('fly')) {
    const pg = await open(1180, 820); await lang(pg, 'en');
    await go(pg, { view: 'fly', start: 'lineup' }); await drawer(pg, false); await pg.waitForTimeout(400); await none(pg, '«طيران» on the runway');
    await pg.evaluate(() => { window.__flight.set('parking_brake', 'SET'); window.__flight.set('stby_batt', 'OFF'); window.__flight.press('afcs_ap'); }); await pg.waitForTimeout(300); await none(pg, 'the messages of «طيران»'); await shot(pg, 'fly-en');
    await press(pg, '[data-set]'); await none(pg, 'the settings'); await shot(pg, 'settings-en'); await pg.evaluate(() => window.__flight.flight.closeSettings());
    await pg.evaluate(() => window.__flight.radio.open()); await none(pg, 'the radio');
    const calls = await pg.evaluate(() => window.__flight.radio.info().calls || []);
    for (const c of calls) { await pg.evaluate((x) => window.__flight.radio.select(x), c); const l = await left(pg); if (l.length) ok(false, `1180x820: the radio call ${c}: ${JSON.stringify(l)}`); }
    await pg.evaluate(() => window.__flight.radio.tower(false)); await none(pg, `the radio’s ${calls.length} calls, the tower closed`); await shot(pg, 'radio-en');
    await pg.evaluate(() => { window.__flight.radio.tower(true); });
    // on an upright phone the chosen call's phrase is in sight above the talk key, in English too (ق204, review EN-2)
    await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(400);
    const say = []; for (const c of calls) { await press(pg, `[data-rcall="${c}"]`); say.push(await pg.evaluate((id) => { const q = (s) => document.querySelector('.fl-radio ' + s).getBoundingClientRect(), s = q('.fl-radio-say'), t = q('.fl-radio-tx'), r = document.querySelector('.fl-radio').getBoundingClientRect(); return { id, h: s.height, seen: Math.min(s.bottom, t.top, r.bottom) - Math.max(s.top, r.top) }; }, c)); }
    ok(say.length > 4 && say.every((x) => x.h > 10 && x.seen >= Math.min(x.h, 40) - 1), `390x844: each call's English phrase in sight above the talk key ${JSON.stringify(say.filter((x) => x.seen < Math.min(x.h, 40) - 1))}`);
    await shot(pg, 'radio-phone-en'); await pg.setViewportSize({ width: 1180, height: 820 }); await pg.waitForTimeout(300); await pg.evaluate(() => window.__flight.radio.close());
    await go(pg, { view: 'fly', start: 'ramp_cold' });
    await pg.evaluate(() => window.__flight.walk.open()); await pg.waitForTimeout(300); await none(pg, 'the walk-around'); await shot(pg, 'walk-en');
    const { POINTS } = await import(require('url').pathToFileURL(path.join(ROOT, 'sim/walkaround.js')).href);
    for (const p of POINTS) { await pg.evaluate((x) => { try { window.__flight.walk.openCard(x); } catch {} }, p.id); const l = await left(pg); if (l.length) ok(false, `1180x820: the walk-around’s ${p.id}: ${JSON.stringify(l)}`); }
    await none(pg, `the walk-around’s ${POINTS.length} points`); await pg.evaluate(() => window.__flight.walk.close());
    for (const s of ['ramp_run', 'hold', 'final', 'downwind', 'cruise']) { await go(pg, { view: 'fly', start: s }); await pg.waitForTimeout(200); await none(pg, `the start ${s}`); }
    await go(pg, { view: 'fly', start: 'lineup' }); await pg.evaluate(() => window.__sim.setState({ agl_ft: 30, roll: 80, kias: 90 }));
    const cr = await pg.waitForFunction(() => window.__flight.flight.crash, null, { timeout: 30000 }).then(() => true, () => false); if (cr) { await none(pg, 'the crash'); await shot(pg, 'crash-en'); } else ok(false, '1180x820: no crash to look at');
    await closed(pg);
  }

  // ---------------------------------------------------------------- the lists over the scene, every mission, its debrief
  if (runs('lists')) {
    const pg = await open(1180, 820, { seed: { 'atlas-fly-best': '{"st":2,"sink":420}', 'birjis-xp': '{"xp":120,"aw":{"c7land:c172":1}}', 'birjis-flight-log': '{not json', 'birjis-v2-progress': JSON.stringify(SEED) } });
    await lang(pg, 'en'); await go(pg, { view: 'explore' });
    for (const o of ['scenarios', 'missions', 'logbook']) { await pg.evaluate((x) => window.__flight.over(x), o); await none(pg, o); await shot(pg, `${o}-en`); }
    const ms = await pg.evaluate(() => window.__flight.mission.list().map((m) => m.id));
    for (const m of ms) { await pg.evaluate((x) => window.__flight.over('brief', x), m); const l = await left(pg); ok(!l.length, `1180x820: no Arabic left: the briefing of ${m} ${l.length ? JSON.stringify(l) : ''}`); }
    await shot(pg, 'brief-en'); await pg.evaluate(() => window.__flight.over(null));
    // a mission, its end, the crash
    for (const m of ms) { await go(pg, { view: 'fly', mission: m }); await drawer(pg, true); await pg.waitForTimeout(250); await none(pg, `the mission ${m} on its screen`); if (m === ms[1]) await shot(pg, 'mission-en'); }
    // one mission to its end: the walk-around, every point seen and put right
    await pg.evaluate(() => window.__flight.mission.start('m0_walkaround')); await pg.waitForFunction(() => window.__flight.ready && window.__flight.walk && window.__flight.walk.isOpen, null, { timeout: 60000 });
    await pg.evaluate(() => { const M = window.__flight.mission; for (const p of M.state().walk.points) { const seen = M.walk(p).find((e) => e.kind === 'walk_seen'); for (const it of (seen && seen.items) || []) M.fix(it); } M.board(); });
    await pg.waitForFunction(() => window.__flight.mission.debrief() && window.__flight.mission.debrief().open, null, { timeout: 30000 }); await none(pg, 'the debrief’s question');
    await shot(pg, 'self-en');
    await pg.click('.fl-debrief [data-self="good"]'); await none(pg, 'the debrief'); await shot(pg, 'debrief-en');
    await closed(pg);
  }

  // ---------------------------------------------------------------- a text without its English
  if (runs('line')) {
    const { fail_intro_en: _, ...half } = MODES, pg = await open(1180, 820, { modes: half });
    await go(pg, { view: 'explore' }); await lang(pg, 'en'); await drawer(pg, true); await pg.waitForTimeout(500);
    const lines = () => pg.evaluate(() => ({ n: document.querySelectorAll('[data-ar-only-line]').length, where: !!document.querySelector('.fl-panel [data-ar-only-line]'), text: document.querySelector('[data-ar-only-line]')?.textContent || '', left: [...document.querySelectorAll('[data-only-ar]')].map((e) => [e.lang, e.dir, getComputedStyle(e).direction].join()) }));
    let l = await lines(); ok(l.n === 0, `1180x820: every text has its English: no line ${JSON.stringify(l)}`);
    await mode(pg, 'fail'); await pg.waitForTimeout(500); l = await lines();
    ok(l.n === 1 && l.where && l.text === 'Some texts are in Arabic only for now.' && l.left.length === 1 && l.left[0] === 'ar,rtl,rtl', `1180x820: a text without its English stays Arabic (lang="ar" dir="rtl"), and the drawer says so once ${JSON.stringify(l)}`);
    await shot(pg, 'line-en');
    await pg.click('.fl-mtabs [data-m="explore"]'); await pg.waitForTimeout(500); l = await lines(); ok(l.n === 0 && !l.left.length, `1180x820: with the text gone the line goes ${JSON.stringify(l)}`);
    await mode(pg, 'fail'); await lang(pg, 'ar'); await pg.waitForTimeout(400); l = await lines(); ok(l.n === 0 && !l.left.length, `1180x820: in Arabic no line and no mark ${JSON.stringify(l)}`);
    await closed(pg);
  }

  // ---------------------------------------------------------------- the look
  if (runs('look')) for (const [w, h, touch] of [[390, 844, true], [844, 390, true], [1180, 820, true], [1440, 900, false]]) {
    const pg = await open(w, h, { touch }), t = pg._tag;
    await go(pg, { view: 'explore' }); await drawer(pg, false);
    const dock = async () => { await pg.evaluate(() => { window.__flight.drawer(true); window.__flight.card('stby_batt'); window.__flight.drawer(false); }); await pg.waitForTimeout(250); return pg.evaluate(() => { const r = document.querySelector('.fl-dock .fl-card').getBoundingClientRect(); return [r.left, r.top, r.width].map(Math.round); }); };
    const da = await dock(); await pg.evaluate(() => { for (const x of document.querySelectorAll('.fl-dock [data-close]')) x.click(); });
    await lang(pg, 'en');
    const de = await dock();
    ok(Math.abs(da[0] - de[0]) <= 2 && Math.abs(da[1] - de[1]) <= 2 && Math.abs(da[2] - de[2]) <= 2 && da[2] > 200, `${t}: a control’s card floats where it does in Arabic ${JSON.stringify([da, de])}`);
    await shot(pg, 'card-en');
    await pg.evaluate(() => { for (const x of document.querySelectorAll('.fl-dock [data-close]')) x.click(); });
    const wide = async (what) => { const x = await pg.evaluate(() => { const W = innerWidth, bar = [...document.querySelectorAll('.fl-bar button')].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { k: e.className + e.textContent.trim(), l: r.left, r: r.right, w: r.width, h: r.height }; });
      const p = document.querySelector('.fl-panel'), s = document.querySelector('.fl-stage').getBoundingClientRect(), q = p.hidden ? null : p.getBoundingClientRect();
      const out = [...document.querySelectorAll('.fl-app *')].filter((e) => e.offsetParent && !e.closest('.fl-stage,svg')).filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > W + 1) && !e.closest('.fl-log-wrap'); }).map((e) => e.className || e.tagName);
      return { bar: bar.filter((y) => y.l < -0.5 || y.r > W + 0.5 || y.w < 43.5 || y.h < 43.5), out: out.slice(0, 6), over: q && !(q.right <= s.left + 1 || q.left >= s.right - 1 || q.top >= s.bottom - 1), sw: p.scrollWidth > p.clientWidth + 1 }; });
      ok(!x.bar.length && !x.out.length && !x.over && !x.sw, `${t}: ${what}: inside the screen, 44 px, the drawer beside the scene ${JSON.stringify(x)}`); };
    await wide('«استكشاف»');
    await drawer(pg, true); await pg.waitForTimeout(200); await wide('the drawer open'); await shot(pg, 'drawer-en');
    await drawer(pg, false); await go(pg, { view: 'fly', start: 'lineup' }); await pg.waitForTimeout(400); await wide('«طيران»'); await shot(pg, 'fly-en');
    // the flight controls and the scene's column: in the scene, no word cut
    const cut = await pg.evaluate(() => { const S = document.querySelector('.fl-stage').getBoundingClientRect(); return [...document.querySelectorAll('.fl-ctl button, .fl-ctl span, .fl-mstack > *')].filter((e) => e.offsetParent && !e.classList.contains('fl-ctl-sr')).filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < S.left - 1 || r.right > S.right + 1 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden')); }).map((e) => `${e.className}: ${e.textContent.trim().slice(0, 40)}`); });
    ok(!cut.length, `${t}: the flight controls’ words are whole and in the scene ${JSON.stringify(cut.slice(0, 6))}`);
    for (const o of ['scenarios', 'missions', 'logbook']) { await pg.evaluate((x) => window.__flight.over(x), o); await pg.waitForTimeout(100); await wide(o); await shot(pg, `${o}-en`); }
    await pg.evaluate(() => window.__flight.over(null));
    await closed(pg);
  }

  // ---------------------------------------------------------------- the page alone, its stored language
  if (runs('alone')) {
    const pg = await open(1180, 820, { seed: { 'birjis-lang': 'en' } });
    ok(await lang(pg) === 'en', '1180x820: alone, the app’s stored language (birjis-lang) is the page’s');
    await pg.waitForSelector('[data-enter]'); await none(pg, 'the start page'); await shot(pg, 'start-en');
    for (const s of ['#missions', '#logbook']) { await pg.evaluate((x) => { location.hash = x; }, s); await pg.waitForTimeout(300); await none(pg, `the page’s own ${s}`); }
    await go(pg, { view: 'explore' }); await none(pg, 'the scene opened from it');
    await closed(pg);
    // a visitor: the scene, the modes that need a code, the lists
    const pv = await open(1180, 820, { seed: { 'birjis-lang': 'en' }, me: { user: null, config: {} } }); await go(pv, { view: 'explore' }); await drawer(pv, true); await none(pv, 'a visitor’s «استكشاف»');
    for (const m of ['quiz', 'sim', 'fail']) { await mode(pv, m); await none(pv, `a visitor’s ${m}`); } await shot(pv, 'visitor-en');
    for (const o of ['scenarios', 'missions', 'logbook']) { await pv.evaluate((x) => window.__flight.over(x), o); await none(pv, `a visitor’s ${o}`); }
    await pv.evaluate(() => window.__flight.over('lock', 'الراديو')); await none(pv, 'the lock over the scene'); await shot(pv, 'lock-en'); await closed(pv);
    const p2 = await open(1180, 820); ok(await lang(p2) === 'ar', '1180x820: alone with no stored language: Arabic'); await closed(p2);
  }

  // ---------------------------------------------------------------- what it costs a frame
  if (runs('cost')) {
    const init = () => { const M = window.MutationObserver; window.__moT = []; window.MutationObserver = class extends M { constructor(f) { super((a, o) => { const t = performance.now(); try { f(a, o); } finally { window.__moT.push(performance.now() - t); } }); } }; };
    const pg = await open(1180, 820, { init });
    await go(pg, { view: 'fly', start: 'lineup' }); await drawer(pg, true); await lang(pg, 'en'); await pg.waitForTimeout(1500);
    await pg.evaluate(() => { window.__flight.set('parking_brake', 'OFF'); window.__flight.set('throttle', 1); });
    await pg.waitForFunction(() => window.__sim.state().kias > 20, null, { timeout: 60000 }).catch(() => {});
    // the busiest it gets by hand: the throttle's sheet open and the lever moving, its value read out in words each time
    await pg.evaluate(() => { window.__flight.card('throttle'); const e = document.querySelector('.fl-dock .fl-card [data-control]'); if (e) e.click(); let k = 0; window.__mv = setInterval(() => window.__flight.set('throttle', 1 - 0.01 * (++k % 20)), 50); });
    const c = await pg.evaluate(() => new Promise((done) => { window.__moT.length = 0; const k0 = window.__sim.state().kias, f0 = window.__flight.state().frames, t0 = performance.now(); setTimeout(() => done({ kias: [k0, window.__sim.state().kias].map(Math.round), frames: window.__flight.state().frames - f0, s: (performance.now() - t0) / 1000, t: window.__moT }), 5000); }));
    // the longest tenth is left out: the time another process took the processor away (the checks run beside each other)
    const sum = (l) => l.reduce((x, y) => x + y, 0), t = c.t.sort((x, y) => x - y), ms = sum(t.slice(0, Math.floor(t.length * 0.9))) / Math.max(1, c.frames);
    ok(c.frames > 0 && t.length > 5 && ms < 1, `1180x820: «طيران», the takeoff run (${c.kias.join(' to ')} KIAS), the throttle moving in its open sheet: ${ms.toFixed(3)} ms a frame (${t.length} batches in ${c.frames} frames, ${c.s.toFixed(1)} s; with the longest tenth ${(sum(t) / Math.max(1, c.frames)).toFixed(3)} ms, the longest batch ${Math.max(...t).toFixed(1)} ms)`);
    await closed(pg);
  }

  await b.close(); srv.close();
  console.log(`\n${oks.length} passed, ${fails.length} failed`);
  if (fails.length) { console.log(fails.map((f) => '- ' + f).join('\n')); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
