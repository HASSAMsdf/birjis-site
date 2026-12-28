// Every mission flown to its debrief in the page (Phase 7, decisions ق195–ق197): /c172/flight/ in Chromium (SwiftShader), each mission of
// data/missions.json from its own real start to its debrief with the test pilot, no teleport after the start, and one deliberately bad
// flight where it is cheap. The flights are tests/lib/mission_plans.cjs; the pilot is tests/lib/page_pilot.cjs (the switches by
// window.__flight.set, the yoke, pedals, throttle, mixture, flaps and parking brake by window.__sim.input, the time by window.__sim.step(4)
// with the page paused). m0 (the walk-around alone) is tests/flight_mission_test.js; the same m9 with two items left out is
// tests/flight_full_test.js. The same flights in Node: tests/lib/node_page.mjs.
//   asserted for each flight: the mission's phases in order, one mission_done; the grade and points (S, 100, no aid for a flight without a
//   mistake; the bad ones lose exactly the criterion's own weight rows); every measured value of the debrief found again from the flight
//   model's own track (tests/lib/mission_judge.cjs), not from the score module; the systems after the emergencies; the debrief on the
//   screen (the grade, the criteria not met marked); the logbook's entry, and all of them still there after a reload;
//   no console error, no request to another host.
// The paid texts are placeholders (tests/lib/flight_stubs.cjs), never the real ones.
// usage: node tests/flight_missions_fly_test.js   (about 7 minutes for 4,619 s of flight; sim time is stepped, not waited for)
//   FLY_ONLY=m6_efato,m8_trip some flights only · FLIGHT_SHOTS=<dir> the debriefs' pictures (SHOT_DSF=2 for owner pictures) ·
//   FLY_JSON=<file> the numbers
const http = require('http'), fs = require('fs'), path = require('path');
const { SOLO } = require('./lib/ck_page.cjs');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const PP = require('./lib/page_pilot.cjs');
const PLANS = require('./lib/mission_plans.cjs');
const { judge } = require('./lib/mission_judge.cjs');
const { placeholderModes, PAID_ME } = require('./lib/flight_stubs.cjs');

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || '', DSF = Number(process.env.SHOT_DSF) || 1, ONLY = (process.env.FLY_ONLY || '').split(',').filter(Boolean);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const TICKS = 900;        // method: 30 s of flight between two looks from the test (the mission's log keeps 500 events)
const MAX_S = 2000;       // method: no flight here is as long (the trip is 1,247 s); a phase that never ends stops here
const oks = [], fails = [], nums = [], shots = [];
const ok = (c, m) => { (c ? oks : fails).push(m); if (!c) console.log('  not ok:', m); };   // said at once: the run is long
let ERRS = [];
const report = () => { oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x)); };

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const MISSIONS = J('data/missions.json'), world = J('data/world.json');
  const { makeParams } = await import(path.join(ROOT, 'sim/params.js'));
  const P = makeParams(J('data/c172s-training-values.json'));
  const MODES = await placeholderModes(ROOT), lib = PP.bundle(ROOT);
  const flights = PLANS.filter((f) => !ONLY.length || ONLY.includes(f.key));
  // every mission that flies is in the plans, with a flight that must reach S
  const flown = new Set(PLANS.filter((f) => !f.bad && f.grade === 'S').map((f) => f.id)), ladder = MISSIONS.missions.filter((m) => m.graded !== false && m.phases.length).map((m) => m.id);
  ok(ladder.every((id) => id === 'm0_walkaround' || flown.has(id)), `every mission of the ladder has a flight here (m0 is flight_mission_test's): ${ladder.join(', ')}`);

  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: DSF, reducedMotion: 'reduce' });
  const pg = await ctx.newPage();
  const errs = ERRS = [], far = [];
  pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  pg.on('pageerror', (e) => errs.push('page: ' + String(e.stack || e).slice(0, 400)));
  pg.on('request', (q) => { const u = q.url(); if (!u.startsWith(U) && !/^(data|blob|about):/.test(u)) far.push(u.slice(0, 120)); });
  await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PAID_ME) }));
  await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
  await pg.route('**/api/cockpit/1', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ modes: MODES, facts: {} }) }));
  await pg.goto(U + SOLO);
  await pg.waitForFunction('window.__flight && window.__sim && window.__flight.paid', null, { timeout: 60000 });
  await pg.addScriptTag({ content: lib });
  const ev = (f, a) => pg.evaluate(f, a);
  const frame = () => ev(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));

  for (const flight of flights) {
    const t0 = Date.now(), def = MISSIONS.missions.find((m) => m.id === flight.id), k = (m) => `${flight.key}: ${m}`;
    const C = await PP.config(ROOT, { track: true, ...flight.plan });
    // the mission's own start (attempt 1, no aids), paused in the same call: the flight is the same on every run, step for step
    const s0 = await ev((id) => { const started = window.__flight.mission.start(id, { attempt: 1, aids: 'none' }); window.__sim.pause(); return { started, st: window.__flight.mission.state(), t: window.__sim.state().t, top: window.__flight.mission.top() }; }, flight.id);
    const first = typeof def.phases[0] === 'string' ? def.phases[0] : def.phases[0].id;
    ok(s0.started && s0.st.phase === first, k(`starts in ${s0.st && s0.st.phase}`));
    ok(await ev(`(${PP.script})(${JSON.stringify(C)})`), k('the pilot is aboard'));
    const events = [], goals = {};
    let r = { done: false, phase: null }, t = 0;
    while (!r.done && t < MAX_S) {
      const o = await ev((n) => {
        const r = window.__mpilot.run(n), M = window.__flight.mission, tp = r.missionPhase && r.missionPhase !== 'done' ? M.top() : null;
        return { r, e: M.events(), top: tp && { text: tp.text, panel: tp.panel }, ph: r.missionPhase };
      }, TICKS);
      r = o.r; events.push(...o.e); t = r.t - s0.t;
      if (o.top && !goals[o.ph]) goals[o.ph] = o.top;
      if (r.phase === 'walk') {
        // round the aircraft: every area seen, every cover and the planted defect put right, then aboard (the cards are
        // flight_walk_test's and flight_full_test's)
        events.push(...await ev(() => {
          const M = window.__flight.mission;
          for (const p of M.state().walk.points) for (const e of M.walk(p)) if (e.kind === 'walk_seen') for (const it of e.items) M.fix(it);
          M.board();
          if (window.__flight.walk && window.__flight.walk.isOpen) { const b0 = document.querySelector('.fl-walk [data-wclose], .fl-walk [data-wend]'); if (b0) b0.click(); }
          window.__mpilot.go('before_start');
          return M.events();
        }));
      }
      if (r.phase === 'install') events.push(...await ev(() => { const M = window.__flight.mission; for (const it of ['chocks', 'pitot_cover']) M.install(it); window.__mpilot.go('wait'); return M.events(); }));
    }
    await pg.waitForFunction('window.__flight.mission.debrief() && window.__flight.mission.debrief().open', null, { timeout: 30000 }).catch(() => {});
    const fin = await ev(() => {
      const M = window.__flight.mission, S = window.__mpilot.S, y = window.__flight.sys, sw = {};
      for (const id of ['cb.alt_field', 'eng.mixture', 'fuel.shutoff', 'eng.mags', 'elec.bat']) sw[id] = y.sw[id];
      return { S: JSON.parse(JSON.stringify(S)), e: M.events(), end: { sw, mainV: y.out.elec.mainV, annun: y.out.annun }, db0: M.debrief() };
    });
    events.push(...fin.e);
    const { checks, nums: n } = judge({ flight, def, events, S: fin.S, end: fin.end, P, world });
    for (const [c, m] of checks) ok(c, m);
    // the debrief on the screen: the self-assessment first, then this grade, the criteria not met marked
    await ev(() => window.__flight.mission.rate('good'));
    await frame();
    const db = await ev(() => { const d = window.__flight.mission.debrief(), g = document.querySelector('.fl-debrief .fl-db-g'); return d && { step: d.step, grade: d.grade, points: d.points, saved: d.saved, criteria: d.criteria, shown: g && g.textContent }; });
    // marked "bad": exactly the criteria not met (the skipped run-up too, which costs nothing: its rows are not verified); a "note" row takes nothing (an item only the pilot can confirm, a value out
    // of its band for less than score.grace_s, a value whose row is not verified)
    const of = (st) => (db ? db.criteria.filter((c) => c.st === st).map((c) => c.id) : []), marked = of('bad'), notes = of('note');
    const res = (events.find((e) => e.kind === 'mission_done') || {}).result, rule = (id) => { const c = res && res.criteria.find((x) => x.id === id); return c && c.rule_id; };
    ok(fin.db0 && fin.db0.step === 'self' && db && db.step === 'result' && n && db.shown === n.grade && db.points === n.points && db.saved && db.saved.ok && JSON.stringify(marked.slice().sort()) === JSON.stringify(Object.keys(flight.fails).sort()) && (flight.bad || notes.every((id) => ['chk_unconfirmed', 'brief_out'].includes(rule(id)))),
      k(`the debrief: ${db && db.shown} (${db && db.points}), saved ${JSON.stringify(db && db.saved)}, not met: ${marked.join(', ') || 'none'}; notes: ${notes.map((id) => `${id} ${rule(id)}`).join(', ') || 'none'}`));
    if (flight.id === 'm2_taxi_runup' || flight.id === 'm8_trip') {
      const p = flight.id === 'm2_taxi_runup' ? 'before_takeoff' : 'cruise', g = goals[p];
      ok(g && (p === 'cruise' ? /XKAMR/.test(g.panel) && /10 NM/.test(g.panel) : /27/.test(g.text) && /هنا تنتهي المهمة/.test(g.text)), k(`the page says what ends ${p} (ق197): «${g && (p === 'cruise' ? g.panel.slice(0, 110) : g.text)}»`));
    }
    // the side of the circuit, from the runway's own field in the world (ق216): the panel says to turn left while the aircraft climbs
    if (flight.id === 'm4_pattern') ok(goals.climb && /انعطف يساراً/.test(goals.climb.panel), k(`the page says which way the circuit turns: «${goals.climb && goals.climb.panel.slice(0, 80)}»`));
    if (SHOTS) {
      await ev(() => { const x = document.querySelector('.fl-db-box'); if (x) x.scrollTop = 0; });
      await frame(); await pg.waitForTimeout(400);
      const f = path.join(SHOTS, `debrief-${flight.key}-1280x800.png`); await pg.screenshot({ path: f }); shots.push(f);
    }
    if (n) { n.wall_s = Math.round((Date.now() - t0) / 1000); nums.push(n); }
    console.log(`  ${flight.key}: ${n ? `${n.grade} ${n.points}, ${n.sim_s} s of flight in ${n.wall_s} s` : 'no result'}${fails.length ? ` · ${fails.length} failed so far` : ''}`);
  }
  // ---- the logbook keeps one entry for each flight, also after a reload
  const log = () => ev(() => { const l = window.__flight.mission.logbook(); return l.entries.map((e) => `${e.mission} ${e.grade} ${e.landings}`); });
  const want = nums.map((n) => `${n.id} ${n.grade}`), l1 = await log();
  ok(JSON.stringify(l1.map((x) => x.replace(/ \d+$/, ''))) === JSON.stringify(want), `the logbook has one entry for each flight, in order: ${l1.join(' | ')}`);
  await pg.reload();
  await pg.waitForFunction('window.__flight && window.__flight.mission', null, { timeout: 60000 });
  ok(JSON.stringify(await log()) === JSON.stringify(l1), 'and the same after a reload');
  ok(!errs.length, `no console or page error ${errs.slice(0, 3).join(' | ')}`);
  ok(!far.length, `no request to another host ${far.slice(0, 3).join(' ')}`);
  if (process.env.FLY_JSON) fs.writeFileSync(process.env.FLY_JSON, JSON.stringify(nums, null, 1));
  await b.close(); srv.close();
  report();
  for (const n of nums) console.log('  numbers:', JSON.stringify(n));
  for (const f of shots) console.log('  picture:', f);
  console.log(fails.length ? `MISSIONS FLY FAILED: ${fails.length}` : `MISSIONS FLY OK: ${oks.length} checks, ${nums.length} flights`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { report(); for (const m of ERRS) console.log('page error:', m); console.error(e); process.exit(1); });
