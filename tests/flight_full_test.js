// The full flight in the page (Phase 6, core 2; mission 9 «رحلة كاملة من البرودة إلى التأمين»; decisions ق177–ق178): from cold and
// dark on the ramp to the aircraft secured, on /c172/flight/ in Chromium (SwiftShader), every step on the page's own screens and
// controls, no teleport after the mission's own start:
//   the walk-around on its cards (every point opened, the covers off, the planted defect seen and put right, the pilot boards),
//   the cabin's battery check, the before-start items, the priming and the start, the taxi to the hold-short line of runway 27,
//   the run-up (both magnetos), the line-up, the takeoff, a left circuit, the approach and the landing, the taxi back to the ramp,
//   the shutdown, the securing (the chocks and the pitot cover put back from the mission panel), the debrief and the logbook.
// The pilot is tests/lib/page_pilot.cjs (the cold flight's script of tests/sim/lib/cold_flight.mjs ported to the page): the
// switches by window.__flight.set and the held spring positions' release, the yoke, pedals, throttle, mixture, flaps and parking
// brake by window.__sim.input, the time by window.__sim.step(4) with the page paused (paused from the call that starts the mission,
// before any frame stepped: the flight is the same on every run, step for step).
//   asserted: the mission's phases in the order of data/missions.json; one mission_done, no mission_failed; the grade and points;
//   the criteria the Node full flight passes (tests/sim/mission.test.mjs) pass here too; the debrief's measured values are the flight
//   model's own (the touchdown's distance past the aim point and its sink rate from the touchdown event of window.__sim, the
//   run-up's two magnetos, the nose short of the hold line); the largest move of one control tick (no teleport); the securing
//   after the shutdown and the stamp after it; the logbook entry (stamped, one landing, the hour meter) and still there after a
//   reload; no console error, no request to another host.
// The paid texts are placeholders (tests/lib/flight_stubs.cjs), never the real ones.
// usage: node tests/flight_full_test.js  (under flock with the other browser tests; several minutes)
//   FLIGHT_SHOTS=<dir> keeps the pictures full-*.png (SHOT_DSF=2 for owner pictures), FLIGHT_FULL_JSON=<file> writes the numbers,
//   FULL_VIEW=844x390 flies it on a phone on its side (touch), FULL_TIME=night|dusk the time of day (birjis-flight-settings)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const PP = require('./lib/page_pilot.cjs');
const { placeholderModes, PAID_ME } = require('./lib/flight_stubs.cjs');

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS0 = process.env.FLIGHT_SHOTS || '';
const RUNS = Number(process.env.FULL_RUNS) || 2;   // two flights in two fresh browser contexts: the same numbers (deterministic)
const OUT = process.env.FLIGHT_FULL_JSON || '';
const DSF = Number(process.env.SHOT_DSF) || 1;
const [VW, VH] = (process.env.FULL_VIEW || '1280x800').split('x').map(Number);
const TOUCH = VW < 1000;
const TIME = process.env.FULL_TIME || 'day';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const FT = 0.3048;
const TICKS = 150;              // method: the script runs 5 s of flight between two looks from the test
const TICK_MOVE_MAX_M = 3;      // method: the largest move of one control tick (1/30 s: 100 kt is 1.7 m); a teleport is hundreds
const MISSION = 'm9_full';
const oks = [], fails = [];
const okAll = (c, m) => (c ? oks : fails).push(m);
const r1 = (x, k = 10) => (typeof x === 'number' ? Math.round(x * k) / k : x);
let LAST_ERRS = [];

(async () => {
  if (SHOTS0) fs.mkdirSync(SHOTS0, { recursive: true });
  const MISSIONS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/missions.json'), 'utf8'));
  const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/world.json'), 'utf8'));
  const { defectOf } = await import(path.join(ROOT, 'sim/mission.js'));
  const DEF = MISSIONS.missions.find((m) => m.id === MISSION);
  const AIM_FT = world.standards.markings.aiming_start_ft.v;
  const MODES = await placeholderModes(ROOT);
  const C = await PP.config(ROOT, { start: 'preflight', afterStart: 'chocks', taxiIn: true });
  const lib = PP.bundle(ROOT);

  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  // one flight in a fresh browser context (a new localStorage: the logbook starts empty); run 1 keeps the pictures and the numbers
  async function flyOnce(k) {
  const t0 = Date.now();
  const SHOTS = k === 1 ? SHOTS0 : '';
  const ok = (c, m) => okAll(c, k === 1 ? m : `(run ${k}) ${m}`);
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, isMobile: TOUCH, hasTouch: TOUCH, deviceScaleFactor: DSF, reducedMotion: 'reduce' });
  if (TIME !== 'day') await ctx.addInitScript((t) => { try { if (!localStorage.getItem('birjis-flight-settings')) localStorage.setItem('birjis-flight-settings', JSON.stringify({ v: 1, time: t })); } catch {} }, TIME);
  const pg = await ctx.newPage();
  pg._errs = []; pg._far = []; LAST_ERRS = pg._errs;
  pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
  pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
  pg.on('request', (q) => { const u = q.url(); if (!u.startsWith(U) && !/^(data|blob|about):/.test(u)) pg._far.push(u.slice(0, 120)); });
  await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PAID_ME) }));
  await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
  await pg.route('**/api/cockpit/1', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ modes: MODES, facts: {} }) }));
  await pg.goto(U + '/c172/flight/');
  await pg.waitForFunction('window.__flight && window.__sim && window.__flight.paid', null, { timeout: 30000 });
  const ev = (f, a) => pg.evaluate(f, a);
  const frame = () => ev(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  const settle = (ms = 60000) => pg.waitForFunction('window.__flight.state().fly && window.__flight.state().fly.world.pending === 0', null, { timeout: ms }).then(() => true, () => false);
  const shots = [];
  async function shot(name) {
    if (!SHOTS) return;
    await frame(); await settle(); await frame(); await pg.waitForTimeout(300); await frame();
    const f = path.join(SHOTS, `full-${name}-${VW}x${VH}.png`);
    await pg.screenshot({ path: f }); shots.push(f);
  }
  const mev = [];   // the mission's events (the page keeps the last 500: drained every look)
  const drain = async () => { const e = await ev(() => window.__flight.mission.events()); mev.push(...e); return e; };

  // ---- the start: «ابدأ» of mission 9 (the hook's start: the ladder's lock is the screens' test), paused in the same call
  const s0 = await ev((id) => { const okStart = window.__flight.mission.start(id); window.__sim.pause(); return { okStart, st: window.__flight.mission.state(), sim: window.__sim.state(), items: window.__flight.walk.items(), attempt: window.__flight.mission.attempt }; }, MISSION);
  const defect = defectOf(MISSIONS, 1, s0.attempt);
  ok(s0.okStart && s0.st.phase === 'preflight' && s0.sim.paused && s0.sim.onGround && s0.sim.rpm === 0 && s0.sim.chocks && s0.items.includes(defect),
    `${MISSION} starts cold and dark, paused before any frame: phase ${s0.st.phase}, ${s0.sim.rpm} RPM, chocks ${s0.sim.chocks}, on the ramp at ${r1(s0.sim.x_m)},${r1(s0.sim.z_m)}; attempt ${s0.attempt}, the planted defect ${defect} (sim/mission.js defectOf, seed 1) among the items ${s0.items.join(',')}`);
  await pg.waitForFunction('window.__flight.walk && window.__flight.walk.isOpen', null, { timeout: 60000 }).catch(() => {});
  await pg.addScriptTag({ content: lib });
  ok(await ev(`(${PP.script})(${JSON.stringify(C)})`), 'the pilot script is in the page (tests/lib/page_pilot.cjs, pilot.mjs bundled)');

  // ---- the cabin: the battery on, then off (the fuel gauges and the flaps of the IM's preflight), then the walk-around
  let r = await ev(() => window.__mpilot.run(1000));
  ok(r.phase === 'walk', `the cabin's battery check done (${r1(r.t)} s): ${r.phase}`);
  const pts = await ev(() => window.__flight.walk.state().points.map((p) => ({ id: p.id, present: p.present })));
  const dp = pts.find((p) => p.present.includes(defect));
  if (dp) { await ev((id) => window.__flight.walk.openCard(id), dp.id); await shot('01-walk-defect'); }
  for (const p of pts) {
    await ev((id) => window.__flight.walk.openCard(id), p.id);
    if (p.present.length) for (const it of p.present) await pg.click(`.fl-walk-card [data-wact="${it}"]`);
    else await pg.click('.fl-walk-card [data-wv="ok"]');
  }
  const wr = await ev(() => ({ res: window.__flight.walk.result(), mst: window.__flight.mission.state().walk }));
  ok(wr.res.complete && wr.res.marked === pts.length && !wr.res.left.length && JSON.stringify(wr.mst.seen.slice().sort()) === JSON.stringify(wr.mst.points.slice().sort()) && !wr.mst.covers.length && wr.mst.fixed,
    `the walk-around on its cards: ${wr.res.marked}/${pts.length} points, the mission's areas ${wr.mst.seen.join(',')}, the defect ${defect} at ${dp && dp.id} put right ${wr.mst.fixed}, covers left ${wr.mst.covers.length}`);
  await pg.click('.fl-walk [data-wend]');
  await frame();
  const bd = await ev(() => ({ st: window.__flight.mission.state(), chocks: window.__sim.state().chocks, walk: window.__flight.walk.isOpen }));
  await ev(() => window.__mpilot.go('before_start'));
  const bd1 = await ev(() => { window.__mpilot.run(1); return window.__flight.mission.state().phase; });
  ok(bd.st.walk.boarded && !bd.chocks && !bd.walk && bd1 === 'before_start', `aboard by «انتهت الجولة»: boarded ${bd.st.walk.boarded}, the chocks off ${!bd.chocks}, the walk-around closed ${!bd.walk}; the mission's next update: ${bd1}`);

  // ---- the flight: 5 s between two looks; pictures at the moments (FLIGHT_SHOTS)
  const pic = {};
  let guard = 0;
  while (!r.done && guard++ < 2000) {
    r = await ev((n) => window.__mpilot.run(n), TICKS);
    await drain();
    if (SHOTS) {
      if (r.phase === 'start' && r.rpm > 300 && !pic.start) {
        pic.start = true;
        await ev(() => document.querySelector('.fl-mpanel') && document.querySelector('.fl-mpanel').scrollIntoView({ block: 'start' }));
        await shot('02-cold-start-checklist');
      }
      if (r.phase === 'taxi_out' && r.gs_kt > 5 && !pic.taxi) {
        pic.taxi = true;
        await ev(() => window.__flight.radio && window.__flight.radio.open());
        await shot('03-taxi-radio');
        await ev(() => window.__flight.radio && window.__flight.radio.close());
      }
      if (r.phase === 'takeoff' && r.agl_ft > 30 && !pic.to) { pic.to = true; await ev(() => window.__flight.flight.cycleCamera()); await shot('04-takeoff-chase'); await ev(() => { const f = window.__flight.flight; while (f.cycleCamera() !== 'cockpit'); return true; }); }
      if (r.phase === 'downwind' && !pic.dw) {
        const co = await ev(() => window.__flight.mission.top());
        if (co && co.coach) { pic.dw = true; await shot('05-pattern-coach'); }
        else if (r.x_m > C.THR[0] - 200) { pic.dw = true; await shot('05-pattern'); }
      }
      if (r.phase === 'final' && r.agl_ft < 350 && !pic.fin) { pic.fin = true; await shot('06-final-papi'); }
      if (r.phase === 'rollout' && !pic.td) { pic.td = true; await shot('07-touchdown'); }
      if (r.phase === 'shutdown' && !pic.sd) { pic.sd = true; await shot('08-shutdown'); }
    }
    if (r.phase === 'install') {
      // the securing from the mission panel: the chocks and the pitot cover back on
      await pg.waitForSelector('.fl-mpanel [data-install="chocks"]', { timeout: 15000 });
      await ev(() => document.querySelector('.fl-mpanel [data-install="chocks"]').scrollIntoView({ block: 'center' }));
      if (SHOTS) await shot('09-secure');
      for (const it of ['chocks', 'pitot_cover']) {
        await pg.waitForSelector(`.fl-mpanel [data-install="${it}"]`, { timeout: 15000 });
        await ev((i) => document.querySelector(`.fl-mpanel [data-install="${i}"]`).scrollIntoView({ block: 'center' }), it);
        await pg.click(`.fl-mpanel [data-install="${it}"]`);
      }
      await drain();
      await ev(() => window.__mpilot.go('wait'));
    }
  }
  const S = await ev(() => JSON.parse(JSON.stringify(window.__mpilot.S)));
  await pg.waitForFunction('window.__flight.mission.debrief() && window.__flight.mission.debrief().open', null, { timeout: 30000 }).catch(() => {});
  await drain();
  const sEnd = await ev(() => window.__sim.state());

  // ---- the checks
  const phases = mev.filter((e) => e.src === 'mission' && e.kind === 'phase_change').map((e) => e.to);
  const done = mev.filter((e) => e.src === 'mission' && e.kind === 'mission_done'), failed = mev.filter((e) => e.src === 'mission' && e.kind === 'mission_failed');
  console.log('  script phases:', S.log.map((p) => `${p.name}@${p.t}`).join(' '));
  ok(!S.crash && !sEnd.crashed, `no crash (${JSON.stringify(S.crash || sEnd.crashed || null)})`);
  ok(JSON.stringify(phases) === JSON.stringify(DEF.phases.map((p) => (typeof p === 'string' ? p : p.id))),
    `the mission's phases in the order of data/missions.json: ${phases.join(' → ')}`);
  ok(done.length === 1 && !failed.length, `one mission_done (${done.length}), no mission_failed (${failed.length})`);
  ok(S.jump < TICK_MOVE_MAX_M, `no teleport: the largest move in one control tick ${r1(S.jump, 1000)} m (under ${TICK_MOVE_MAX_M} m)`);
  const res = done.length ? done[0].result : null, lb = done.length ? done[0].logbook : null;
  const crit = (id) => (res ? res.criteria.find((c) => c.id === id) : null);
  if (res) {
    ok(/^[SABC]$/.test(res.grade) && res.points > 0, `the grade ${res.grade}, ${res.points} points, aids ${res.aids}`);
    for (const id of ['preflight_defect', 'preflight_covers', 'hold_short', 'runup_check', 'takeoff_vy', 'pattern_alt', 'approach_spd', 'touchdown_zone', 'touchdown_sink', 'brake_check']) {
      const c = crit(id);
      ok(c && c.pass === true, `${id} passes: measured ${JSON.stringify(c && c.measured)}, limit ${JSON.stringify(c && c.limit)}, rule ${c && c.rule_id}`);
    }
    const td = S.events.find((e) => e.kind === 'touchdown');
    const tz = crit('touchdown_zone'), sk = crit('touchdown_sink');
    ok(td && tz && Math.abs(tz.measured - r1(td.x_from_thr_m / FT - AIM_FT)) < 0.051 && Math.abs(sk.measured - r1(td.sink_fps)) < 0.051,
      `the debrief's touchdown is the flight model's: ${tz && tz.measured} ft past the aim point (touchdown event ${td && r1(td.x_from_thr_m / FT)} ft past the threshold − ${AIM_FT} ft), sink ${sk && sk.measured} ft/s (event ${td && r1(td.sink_fps, 100)})`);
    ok(crit('runup_check').measured === 2 && crit('hold_short').measured < 0 && S.samples.runup && S.samples.runup.drop_l > 0 && S.samples.runup.drop_r > 0,
      `the run-up: both magnetos (${crit('runup_check').measured}; drops ${S.samples.runup && S.samples.runup.drop_l} / ${S.samples.runup && S.samples.runup.drop_r} RPM at ${S.samples.runup && S.samples.runup.rpm}); the nose ${crit('hold_short').measured} ft from the hold line`);
    const inst = mev.filter((e) => e.src === 'mission' && e.kind === 'item_installed').map((e) => e.item);
    const iSec = mev.findIndex((e) => e.src === 'mission' && e.kind === 'phase_change' && e.to === 'secure'), iDone = mev.findIndex((e) => e.src === 'mission' && e.kind === 'mission_done');
    ok(JSON.stringify(inst) === JSON.stringify(['chocks', 'pitot_cover']) && iSec >= 0 && iDone > iSec && lb && lb.secured,
      `secured from the mission panel (${inst.join(', ')}), the stamp after it (secure at event ${iSec}, done at ${iDone}), secured ${lb && lb.secured}`);
  }
  // the debrief on the screen: the self-assessment first, then the grade of the result
  const db0 = await ev(() => window.__flight.mission.debrief());
  await ev(() => window.__flight.mission.rate('good'));
  await frame();
  const db = await ev(() => window.__flight.mission.debrief());
  ok(db0 && db0.open && db0.step === 'self' && db && db.step === 'result' && res && db.grade === res.grade && db.points === res.points && db.saved && db.saved.ok && db.saved.stamp,
    `the debrief: «كيف كان طيرانك؟» first (${db0 && db0.step}), then grade ${db && db.grade} (${db && db.points}), saved ${JSON.stringify(db && db.saved)}`);
  if (SHOTS) { await ev(() => { const b0 = document.querySelector('.fl-db-box'); if (b0) b0.scrollTop = 0; }); await shot('10-debrief'); }
  // the logbook: the entry, and after a reload
  const lbk = await ev(() => window.__flight.mission.logbook());
  const ent = lbk.entries.filter((e) => e.mission === MISSION);
  const e1 = ent[ent.length - 1];
  ok(ent.length === 1 && e1.stamp && e1.landings === 1 && e1.hobbs_h > 0 && e1.air_h > 0 && e1.dep === 'XSDR' && e1.arr === 'XSDR' && res && e1.grade === res.grade && lbk.summary.missions[MISSION] && lbk.summary.missions[MISSION].stamp,
    `the logbook entry: ${e1 ? `${e1.dep} → ${e1.arr}, ${e1.hobbs_h} h hour meter, ${e1.air_h} h in the air, ${e1.landings} landing, grade ${e1.grade}, stamp ${e1.stamp}` : 'none'}`);
  await pg.reload();
  await pg.waitForFunction('window.__flight && window.__flight.mission', null, { timeout: 30000 });
  const after = await ev(() => { const l = window.__flight.mission.logbook(); return { n: l.entries.filter((e) => e.mission === 'm9_full').length, best: l.summary.missions.m9_full && l.summary.missions.m9_full.best }; });
  ok(after.n === 1 && res && after.best === res.grade, `after a reload the logbook keeps it: ${after.n} entry, best ${after.best}`);
  if (SHOTS) {
    await ev(() => { location.hash = '#logbook'; });
    await pg.waitForSelector('.fl-log', { timeout: 30000 }).catch(() => {});
    await pg.waitForTimeout(400);
    const f = path.join(SHOTS, `full-11-logbook-${VW}x${VH}.png`); await pg.screenshot({ path: f }); shots.push(f);
  }
  ok(!pg._errs.length, `no console or page error ${pg._errs.slice(0, 3).join(' | ')}`);
  ok(!pg._far.length, `no request to another host ${pg._far.slice(0, 3).join(' ')}`);

  // the numbers of this flight (decision ق178; the docs quote them)
  const nums = {
    view: `${VW}x${VH}`, time: TIME, wall_s: Math.round((Date.now() - t0) / 1000), sim_s: r1(sEnd.t - s0.sim.t), defect, grade: res && res.grade, points: res && res.points, aids: res && res.aids,
    criteria: res ? res.criteria.map((c) => ({ id: c.id, pass: c.pass, measured: c.measured, limit: c.limit, rule: c.rule_id, deducted: c.deducted, verified: c.verified })) : null,
    touchdown: S.samples.touchdown ? { x_from_thr_ft: r1(S.samples.touchdown.x_from_thr_m / FT), sink_fps: r1(S.samples.touchdown.sink_fps, 100), kias: r1(S.samples.touchdown.kias), cl_dev_m: r1(S.samples.touchdown.cl_dev_m, 100) } : null,
    logbook: lb, entry: e1 || null, samples: S.samples, script: S.log, phases, jump_m: r1(S.jump, 1000), end: { x_m: r1(sEnd.x_m), z_m: r1(sEnd.z_m), hdg: r1(sEnd.hdg), rpm: sEnd.rpm },
  };
  console.log('  numbers:', JSON.stringify({ grade: nums.grade, points: nums.points, aids: nums.aids, sim_s: nums.sim_s, wall_s: nums.wall_s, touchdown: nums.touchdown, hobbs_h: lb && lb.hobbs_h, air_s: lb && lb.air_s }));
  if (res) console.log('  criteria:', res.criteria.map((c) => `${c.id}=${JSON.stringify(c.measured)}${c.pass === false ? `(FAIL ${c.rule_id} -${c.deducted})` : ''}`).join(' '));
  if (OUT && k === 1) fs.writeFileSync(OUT, JSON.stringify(nums, null, 1));
  for (const f of shots) console.log('  picture:', f);
  await ctx.close();
  return nums;
  }
  const runs = [];
  for (let k = 1; k <= RUNS; k++) runs.push(await flyOnce(k));
  // deterministic: every number of the flight the same on each run (the wall time and the entry's calendar date aside)
  const same = (n) => JSON.stringify({ ...n, wall_s: 0, entry: n.entry ? { ...n.entry, date: '' } : null });
  if (RUNS > 1) okAll(runs.every((n) => same(n) === same(runs[0])),
    `deterministic: ${RUNS} flights in fresh browser contexts give the same numbers (${runs.map((n) => `${n.grade} ${n.points}, touchdown ${n.touchdown && n.touchdown.x_from_thr_ft} ft / ${n.touchdown && n.touchdown.sink_fps} ft/s, ${n.sim_s} s`).join(' | ')})`);
  await b.close(); srv.close();
  oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  console.log(fails.length ? `FLIGHT FULL FAILED: ${fails.length}` : `FLIGHT FULL OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x)); for (const m of LAST_ERRS) console.log('page error:', m); console.error(e); process.exit(1); });
