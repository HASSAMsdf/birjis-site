// A whole left circuit flown by the page's own loop (Phase 5, W11; decision ق148 «إضافة C2»): from the «lineup» start on
// runway 27 the take-off, the climb, the crosswind and downwind legs at the pattern altitude, the base, the final on the PAPI, the
// landing and the stop on the runway. The pilot is the script of tests/lib/circuit_fly.cjs, injected into the page.
// The page is paused and stepped with window.__sim.step(4) (the script moves the controls every 4 steps, 30 Hz, as the Node
// cold flight); frames are drawn only where the test needs the world: on the final (the PAPI's colours are the world's, seen
// from the pilot's eye) and for the pictures.
//   asserted: a liftoff event; on the downwind, from the level-off to abeam the threshold, the altitude within ±100 ft of the
//   airport's pattern altitude (world.json tpa_ft); the runway 27 PAPI on the final: two white two red in at least
//   PAPI_ON_PATH of the readings between PAPI_BAND_FT (one reading would pass a dive through the path: review F7), and never
//   four red below PAPI_LOW_FT;
//   one touchdown, inside the painted touchdown zone of runway 27 (sim/markings.js runwayLayout: from the threshold to the
//   end of its last touchdown-zone bar group) and on the centreline: both main wheels inside the unpainted lane between the
//   touchdown-zone and aiming-point bars (their inner edges inner_ft/2 either side of the centreline: |off| + half the main
//   wheels' track ≤ inner_ft/2), the lane a pilot aims the wheels at; no crash and no flight-model alarm event (stall,
//   excursion, hard landing, tail strike); the aircraft stopped (under 0.5 kt) on the runway.
// usage: node tests/flight_circuit_test.js  (under flock with the other browser tests; FLIGHT_SHOTS=<dir> keeps the pictures
// circuit-*.png, FLIGHT_CIRCUIT_JSON=<file> writes the samples)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { SOLO } = require('./lib/ck_page.cjs'), { circuit, circuitScript, FT, STOP_KT } = require('./lib/circuit_fly.cjs');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const OUT = process.env.FLIGHT_CIRCUIT_JSON || '';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
const PATTERN_TOL_FT = 100;     // the task's pattern-altitude tolerance (the ACS's ±100 ft for altitude in the pattern)
const TICKS_FINAL = 15;         // method: on the final a frame (and a PAPI reading) every 15 control ticks (0.5 s)
const TICKS_CHUNK = 150;        // method: elsewhere the script runs 5 s of flight between two looks from the test
// the final on the PAPI (review F7 of the free-flight core: «seen once» passed any approach that crossed the path once)
const PAPI_BAND_FT = [100, 500];  // method: the part of the final the PAPI is judged on (stabilised below 500 ft AGL, before the flare)
const PAPI_ON_PATH = 0.6;         // method: at least this part of the readings in that band two white two red
const PAPI_LOW_FT = 300;          // method: below this height never four red (well under the path near the ground)
const oks = [], fails = [];
const ok = (c, m) => (c ? oks : fails).push(m);
const r1 = (x, k = 10) => (typeof x === 'number' ? Math.round(x * k) / k : x);
let LAST_ERRS = [];

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  // the Node side: world.json, the runway's painted touchdown zone, the airframe's contacts, the pilot bundle
  const { lib, CFG, APT, RWY, END27, L27, halfTrack_m } = await circuit(ROOT);
  const tdzEnd_ft = Math.max(...L27.tdz.groups.map((g) => g.at_ft)) + L27.tdz.bar_len_ft;
  const laneHalf_m = (L27.tdz.inner_ft / 2) * FT;

  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const pg = await ctx.newPage();
  pg._errs = []; pg._far = []; LAST_ERRS = pg._errs;
  pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
  pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
  pg.on('request', (q) => { const u = q.url(); if (!u.startsWith(U) && !/^(data|blob|about):/.test(u)) pg._far.push(u.slice(0, 120)); });
  await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PAID_ME) }));
  await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
  await pg.route('**/api/cockpit/1', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"modes":null,"facts":{}}' }));
  await pg.goto(U + SOLO);
  await pg.waitForFunction('window.__flight && window.__sim && window.__flight.paid', null, { timeout: 30000 });
  const ev = (f, a) => pg.evaluate(f, a);
  const frame = () => ev(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))));
  const settle = (ms = 60000) => pg.waitForFunction('window.__flight.state().fly && window.__flight.state().fly.world.pending === 0', null, { timeout: ms }).then(() => true, () => false);
  const shots = [];
  async function shot(name) {
    await frame(); await settle(); await frame();
    const f = path.join(SHOTS, `circuit-${name}.png`);
    await pg.screenshot({ path: f }); shots.push(f);
  }

  await ev(() => window.__flight.fly('lineup'));
  await pg.waitForFunction('window.__flight.ready && window.__flight.screen === "flight"', null, { timeout: 60000 });
  ok(await settle(90000), 'the lineup start: the world settled');
  await ev(() => window.__sim.pause());
  const s0 = await ev(() => window.__sim.state());
  ok(s0.onGround && Math.abs(s0.x_m - END27.thr[0]) < 5 && Math.abs(s0.z_m - END27.thr[1]) < 2 && Math.abs(s0.hdg - END27.hdg) < 1 && s0.rpm > 500,
    `lined up on runway 27 at its threshold, engine running: x ${r1(s0.x_m)} z ${r1(s0.z_m)} hdg ${r1(s0.hdg)} ${Math.round(s0.rpm)} RPM, wind ${JSON.stringify(s0.wind)}`);
  await pg.addScriptTag({ content: lib });
  ok(await ev(`(${circuitScript})(${JSON.stringify(CFG)})`), 'the pilot script is in the page (pilot.mjs bundled, the circuit of cold_flight.mjs)');
  await shot('1-lineup');

  // fly: 5 s of flight between two looks, a frame and a PAPI reading every 0.5 s on the final
  const papi = { reads: 0, seen2w2r: 0, first: null, last: null, list: [] };
  let r = { phase: 'takeoff', done: false }, guard = 0, pictured = {};
  while (!r.done && guard++ < 2000) {
    const n = r.phase === 'final' ? TICKS_FINAL : TICKS_CHUNK;
    r = await ev((k) => window.__circuit.run(k), n);
    if (r.phase === 'final' && r.agl_ft > 15) {
      await frame();
      const L = await ev(() => window.__flight.flight.world.papi().filter((l) => l.site === 'XSDR 27').map((l) => l.colour));
      papi.reads++;
      const w = L.filter((c) => c === 'white').length, rd = L.filter((c) => c === 'red').length;
      papi.last = { agl: r1(r.agl_ft), colours: L.join(' ') };
      papi.list.push({ agl: r1(r.agl_ft), w, rd, n: L.length });
      if (L.length === 4 && w === 2 && rd === 2) {
        papi.seen2w2r++;
        if (!papi.first) { papi.first = { agl_ft: r1(r.agl_ft), x_m: r1(r.x_m) }; }
        // the picture once lined up (the turn to final starts on the base leg) and below 400 ft
        if (!pictured.papi && r.agl_ft < 400 && Math.abs(((r.hdg - END27.hdg + 540) % 360) - 180) < 5) { pictured.papi = true; await shot('5-final-papi'); }
      }
    }
    if (r.phase === 'crosswind' && !pictured.climb) { pictured.climb = true; await shot('2-climb'); }
    if (r.phase === 'downwind' && !pictured.dw) {
      const S = await ev(() => window.__circuit.S.abeam);
      if (S) {
        pictured.dw = true;
        await ev(() => window.__flight.flight.cycleCamera());   // the chase camera for the downwind: the runway off the left wing
        await shot('3-downwind-chase');
        await ev(() => { const f = window.__flight.flight; while (f.cycleCamera() !== 'cockpit'); return true; });
      }
    }
    if (r.phase === 'base' && !pictured.base) { pictured.base = true; await shot('4-base'); }
    if (r.phase === 'rollout' && !pictured.td) { pictured.td = true; await shot('6-touchdown'); }
  }
  const S = await ev(() => JSON.parse(JSON.stringify(window.__circuit.S)));
  await shot('7-stopped');
  const sEnd = await ev(() => window.__sim.state());

  // ---- the checks
  const phases = S.log.map((p) => `${p.name}@${r1(p.t)}`).join(' ');
  console.log('  phases:', phases);
  ok(!S.crash && !sEnd.crashed, `no crash (${JSON.stringify(S.crash || sEnd.crashed || null)})`);
  ok(!!S.liftoff, `liftoff: ${S.liftoff ? `${r1(S.liftoff.kias)} KIAS, ${r1(Math.abs(S.liftoff.x_m - END27.thr[0]))} m from the start` : 'none'}`);
  ok(S.dw.n > 50 && S.dw.maxDev <= PATTERN_TOL_FT && S.abeam && Math.abs(S.abeam.msl_ft - APT.tpa_ft) <= PATTERN_TOL_FT,
    `the downwind at the pattern altitude ${APT.tpa_ft} ft ±${PATTERN_TOL_FT}: ${r1(S.dw.minFt)}–${r1(S.dw.maxFt)} ft MSL from the level-off to abeam (largest error ${r1(S.dw.maxDev)} ft, ${S.dw.n} ticks); abeam ${S.abeam ? `${r1(S.abeam.msl_ft)} ft, ${r1(S.abeam.kias)} KIAS, ${r1(S.abeam.z_m)} m from the centreline` : 'never'}`);
  const band = papi.list.filter((x) => x.agl >= PAPI_BAND_FT[0] && x.agl <= PAPI_BAND_FT[1]);
  const onPath = band.filter((x) => x.n === 4 && x.w === 2 && x.rd === 2).length, frac = band.length ? onPath / band.length : 0;
  const low4r = papi.list.filter((x) => x.agl < PAPI_LOW_FT && x.rd === 4);
  const byKind = {}; for (const x of band) { const k = `${x.w}W${x.rd}R`; byKind[k] = (byKind[k] || 0) + 1; }
  ok(band.length >= 10 && frac >= PAPI_ON_PATH && !low4r.length,
    `the runway 27 PAPI on the final: two white two red in ${onPath} of ${band.length} readings between ${PAPI_BAND_FT[0]} and ${PAPI_BAND_FT[1]} ft AGL (${r1(frac * 100)} %, at least ${PAPI_ON_PATH * 100} %; ${JSON.stringify(byKind)}), four red below ${PAPI_LOW_FT} ft: ${low4r.length}; in all ${papi.seen2w2r} of ${papi.reads} readings, the first at ${papi.first ? `${papi.first.agl_ft} ft AGL, ${Math.round(papi.first.x_m - END27.thr[0])} m before the threshold` : '-'}; last ${JSON.stringify(papi.last)}`);
  const tds = S.events.filter((e) => e.kind === 'touchdown'), td = S.td;
  const alarms = S.events.filter((e) => !['liftoff', 'touchdown', 'stall_horn'].includes(e.kind)).map((e) => e.kind);
  ok(tds.length === 1 && alarms.length === 0, `one touchdown (${tds.length}) and no alarm event from the flight model (${alarms.join(', ') || 'none'}; ${S.events.length} events: ${[...new Set(S.events.map((e) => e.kind))].join(', ')})`);
  if (td) {
    const x_ft = td.x_from_thr_m / FT;
    ok(td.x_from_thr_m > 0 && x_ft <= tdzEnd_ft, `touchdown inside the touchdown zone: ${Math.round(td.x_from_thr_m)} m (${Math.round(x_ft)} ft) past the threshold, the painted zone ends at ${tdzEnd_ft} ft (sim/markings.js: its last bar group at ${tdzEnd_ft - L27.tdz.bar_len_ft} ft + ${L27.tdz.bar_len_ft} ft); ${r1(td.sink_fps, 100)} ft/s, ${r1(td.kias)} KIAS, pitch ${r1(td.pitch_deg)}°`);
    ok(Math.abs(td.cl_dev_m) + halfTrack_m <= laneHalf_m, `touchdown on the centreline: ${r1(td.cl_dev_m, 100)} m off, both main wheels (track ${r1(2 * halfTrack_m, 100)} m) inside the lane between the touchdown-zone bars (inner edges ±${r1(laneHalf_m, 100)} m: tolerance ±${r1(laneHalf_m - halfTrack_m, 100)} m)`);
  } else ok(false, 'no touchdown event');
  const onRwy = Math.abs(sEnd.z_m - END27.thr[1]) + halfTrack_m < RWY.width_m / 2 && sEnd.x_m <= END27.thr[0] && sEnd.x_m >= -END27.thr[0];
  ok(S.done && S.stop && sEnd.gs_kt < STOP_KT && sEnd.onGround && onRwy, `stopped on the runway: ${r1(sEnd.gs_kt, 100)} kt at x ${r1(sEnd.x_m)} m (${Math.round(END27.thr[0] - sEnd.x_m)} m past the threshold), ${r1(sEnd.z_m, 100)} m off the centreline, heading ${r1(sEnd.hdg)}`);
  ok(!pg._errs.length, `no console or page error ${pg._errs.slice(0, 3).join(' | ')}`);
  ok(!pg._far.length, `no request to another host ${pg._far.slice(0, 3).join(' ')}`);
  for (const f of shots) console.log('  picture:', f);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ phases: S.log, liftoff: S.liftoff, downwind: S.dw, abeam: S.abeam, papi, touchdown: S.td, stop: S.stop, end: sEnd, events: S.events }, null, 1));
  await b.close(); srv.close();
  oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  console.log(fails.length ? `FLIGHT CIRCUIT FAILED: ${fails.length}` : `FLIGHT CIRCUIT OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x)); for (const m of LAST_ERRS) console.log('page error:', m); console.error(e); process.exit(1); });
