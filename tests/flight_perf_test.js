// The flight screen's frame budget in Chromium (Phase 5, W10; docs/flight-model-plan.md §4 «Performance»; perf.js; decisions
// ق143/ق144 «إضافة C2»). Two devices, each with Chrome's CPU slowed 4x (DevTools Protocol Emulation.setCPUThrottlingRate), lined
// up on runway 27 and then in the cruise start:
//   - «phone»: a 390x844 phone held landscape (viewport 844x390, touch, 3x screen; quality "auto" = low, the same pixel ratio cap and adaptive ratio, ق246)
//   - «desktop»: 1280x800, mouse, a 2x screen (quality "auto" = high: pixel ratio cap 1.5, the adaptive pixel ratio at work)
// For each: the cockpit eye view, the chase camera and the tower camera, a few seconds each, read from __flight.perf() (the
// page's own stage clock: perf.js createStageClock around each stage of flyFrame):
//   - measured against the plan's budget (stable under SwiftShader, but OVER it today: reported as OVER, asserted only under a
//     regression ceiling, CEILING_MS): in the cockpit eye view the p95 of the flight model's and the displays' JS in a 60 fps
//     frame, budget 6 ms: the sim stage scaled to two 1/120 s steps (a SwiftShader frame takes 100+ ms and the loop then steps up to 8
//     times) plus the displays stage (the painters and the 3D cockpit's update), measured in a second window in which the 2D
//     canvas's own drawing calls (fill, stroke, fillRect, strokeRect, clearRect, fillText, strokeText, drawImage, putImageData) do
//     nothing: Chromium here reports its 2D canvas as «unavailable_software» (SystemInfo featureStatus 2d_canvas), so those calls
//     rasterise on the CPU of the page, the work a GPU device does elsewhere. The first window, with the real canvas, is reported
//     (the displays' caches are invalidated after the second window, so they repaint for real). Also asserted: at most 150 draw
//     calls and 300 k triangles; the world builds at most one terrain chunk a frame; outside the seat the displays are not painted;
//     the desktop's pixel ratio drops from 1.5 to 1 after frames over 22 ms; with ?perf=1 the HUD is shown and the User Timing
//     measures «fl:<stage>» exist, without it neither
//   - reported, not asserted: every stage's p50/p95, the frame's whole JS, the frame interval, draw calls and triangles outside
//     the seat. Frame times under SwiftShader (software GL, software 2D canvas) are NOT GPU numbers: the GPU time is checked by hand
//     on a phone.
// usage: node tests/flight_perf_test.js  (run it under flock with the other browser tests; FLIGHT_SHOTS=<dir> keeps the shots,
// FLIGHT_PERF_JSON=<file> writes the numbers)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { SOLO } = require('./lib/ck_page.cjs');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const OUT = process.env.FLIGHT_PERF_JSON || '';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
const THROTTLE = 4;            // the plan's CPU slow-down (§4)
const BUDGET = { simDisplaysMs: 6, calls: 150, triangles: 300000 };   // the plan's cockpit-view budget (§4)
// the sim + displays JS is over the plan's 6 ms today (12.6–16.8 ms at p95 on the quiet C2 runs: TODO-VERIFY «إطار الطيران»;
// decision ق144 «إضافة C2»): reported as OVER, asserted only under this regression ceiling (1.5x the worst quiet C2 run: the
// desktop window holds 30–40 frames, so its p95 is nearly its second-worst frame) until it is brought down
const CEILING_MS = 25;
const overs = [];
const MEASURE_MS = { cockpit: 8000, chase: 5000, tower: 5000 };       // wall time read per view (SwiftShader: 2–10 frames a second)
const oks = [], fails = [];
const ok = (c, m) => (c ? oks : fails).push(m);
const r1 = (x, k = 10) => (typeof x === 'number' ? Math.round(x * k) / k : x);
let LAST_ERRS = [];

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const report = {};

  async function open(o) {
    const ctx = await b.newContext({ viewport: { width: o.w, height: o.h }, isMobile: !!o.touch, hasTouch: !!o.touch, deviceScaleFactor: o.dpr || 1, reducedMotion: 'reduce' });
    const pg = await ctx.newPage();
    pg._errs = []; pg._far = []; LAST_ERRS = pg._errs;
    pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    pg.on('request', (q) => { const u = q.url(); if (!u.startsWith(U) && !/^(data|blob|about):/.test(u)) pg._far.push(u.slice(0, 120)); });
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PAID_ME) }));
    await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
    await pg.route('**/api/cockpit/1', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"modes":null,"facts":{}}' }));
    await pg.goto(U + SOLO + (o.query || ''));
    await pg.waitForFunction('window.__flight && window.__sim && document.querySelector("[data-enter]")', null, { timeout: 30000 });
    await pg.waitForFunction('window.__flight.paid', null, { timeout: 30000 });
    pg._cdp = await ctx.newCDPSession(pg);
    return pg;
  }
  const ev = (pg, f, a) => pg.evaluate(f, a);
  const settle = (pg, ms = 90000) => pg.waitForFunction('window.__flight.state().fly && window.__flight.state().fly.world.pending === 0', null, { timeout: ms }).then(() => true, () => false);
  const throttle = (pg, rate) => pg._cdp.send('Emulation.setCPUThrottlingRate', { rate });
  // read the page's own frame statistics over `ms` of wall time, from a fresh start
  async function measure(pg, ms) {
    await ev(pg, () => window.__flight.perf(true));
    await pg.waitForTimeout(ms);
    return ev(pg, () => window.__flight.perf());
  }
  // the 2D canvas's drawing calls made no-ops (the second cockpit window), then put back and the displays' caches invalidated
  const RASTER = ['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'drawImage', 'putImageData'];
  const noRaster = (pg, on) => ev(pg, ([on, names]) => {
    const P = CanvasRenderingContext2D.prototype, O = OffscreenCanvasRenderingContext2D ? OffscreenCanvasRenderingContext2D.prototype : null;
    for (const Q of [P, O].filter(Boolean)) {
      if (on) { Q.__real = Q.__real || {}; for (const n of names) { Q.__real[n] = Q[n]; Q[n] = function () {}; } }
      else if (Q.__real) { for (const n of names) Q[n] = Q.__real[n]; delete Q.__real; }
    }
    if (!on) window.__flight.displays.invalidate();
    return true;
  }, [on, RASTER]);
  const line = (p) => `frames ${p.n} (drawn ${p.rendered}), steps p50 ${p.steps.p50}; ms p50/p95: sim ${r1(p.p50.sim, 100)}/${r1(p.p95.sim, 100)}, displays ${r1(p.p50.displays, 100)}/${r1(p.p95.displays, 100)}, camera ${r1(p.p50.camera, 100)}/${r1(p.p95.camera, 100)}, render ${r1(p.p50.render)}/${r1(p.p95.render)}, frame JS ${r1(p.p50.frame)}/${r1(p.p95.frame)}; interval p50 ${r1(p.interval.p50)} ms; sim+displays p95 as run ${r1(p.simDisplays.p95, 100)}, in a 60 fps frame ${r1(p.sim2Displays.p95, 100)}; calls ≤ ${p.calls.max}, triangles ≤ ${p.triangles.max}; pixel ratio ${p.dprNow}`;

  for (const dev of [
    { tag: 'phone 844x390', w: 844, h: 390, touch: true, dpr: 3, query: '&perf=1', quality: 'low' },
    { tag: 'desktop 1280x800', w: 1280, h: 800, touch: false, dpr: 2, query: '', quality: 'high' },
  ]) {
    const pg = await open(dev);
    const R = (report[dev.tag] = {});
    for (const start of ['lineup', 'cruise']) {
      await ev(pg, (id) => window.__flight.fly(id), start);
      await pg.waitForFunction('window.__flight.ready && window.__flight.screen === "flight"', null, { timeout: 60000 });
      const settled = await settle(pg);
      const f0 = await ev(pg, () => window.__flight.perf());
      ok(settled && f0.quality === dev.quality, `${dev.tag} ${start}: the world settled, quality ${f0.quality}, pixel ratio ${f0.dprNow} (cap ${f0.cap})`);
      await throttle(pg, THROTTLE);
      for (const cam of ['cockpit', 'chase', 'tower']) {
        if (cam !== 'cockpit') { await ev(pg, () => window.__flight.flight.cycleCamera()); await settle(pg, 30000); await pg.waitForTimeout(600); }
        const p = await measure(pg, MEASURE_MS[cam]);
        R[`${start} ${cam}`] = p;
        console.log(`  ${dev.tag} ${start} ${cam}: ${line(p)}`);
        if (cam === 'cockpit') {
          await noRaster(pg, true);
          const j = await measure(pg, MEASURE_MS.cockpit);
          await noRaster(pg, false);
          R[`${start} cockpit JS`] = j;
          console.log(`  ${dev.tag} ${start} cockpit, 2D canvas drawing calls off: ${line(j)}`);
          const over = !(j.sim2Displays.p95 < BUDGET.simDisplaysMs);
          if (over) overs.push(`${dev.tag} ${start}: ${r1(j.sim2Displays.p95, 100)} ms (sim ${r1(j.p95.sim / Math.max(1, j.steps.p50) * 2, 100)} ms for two steps at p95, displays ${r1(j.p95.displays, 100)} ms at p95)`);
          ok(j.sim2Displays.n >= 5 && j.sim2Displays.p95 < CEILING_MS,
            `${dev.tag} ${start} cockpit eye, CPU ×${THROTTLE}: the p95 of the flight model's and the displays' JS in a 60 fps frame ${r1(j.sim2Displays.p95, 100)} ms, ${over ? 'OVER' : 'within'} the budget of ${BUDGET.simDisplaysMs} ms, under the regression ceiling of ${CEILING_MS} ms (${j.sim2Displays.n} frames; with the software 2D canvas's drawing: ${r1(p.sim2Displays.p95, 100)} ms; as run with ${p.steps.p50} steps a frame: ${r1(p.simDisplays.p95, 100)} ms)`);
          // the screens' turns (ق160): on these slow frames the PFD gets about two for each of the MFD's (at most 15 a second against 10), and a key on the MFD's
          // bezel repaints the MFD on the next frame (displays.poke), not at its turn
          const pp = j.paint, ratio = pp.mfd.count ? pp.pfd.count / pp.mfd.count : Infinity;
          ok(ratio >= 1.3 && ratio <= 3, `${dev.tag} ${start} cockpit eye: PFD ${pp.pfd.count} paints, MFD ${pp.mfd.count} (${r1(ratio, 100)} : 1; the rates 15 : 10, the PFD first when both are late)`);
          const poke = await ev(pg, async () => {
            const F = window.__flight, before = F.perf().paint.mfd;
            F.turn('mfd_fms_outer', 1);
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            const after = F.perf().paint.mfd;
            F.turn('mfd_fms_outer', -1);
            return { poked: after.poked - before.poked, count: after.count - before.count };
          });
          ok(poke.poked >= 1, `${dev.tag} ${start}: an MFD key is answered on the next frame (${poke.poked} poked paint, ${poke.count} MFD paints in two frames)`);
          ok(p.calls.max > 0 && p.calls.max <= BUDGET.calls && p.triangles.max > 0 && p.triangles.max <= BUDGET.triangles,
            `${dev.tag} ${start} cockpit eye: ≤ ${p.calls.max} draw calls (budget ${BUDGET.calls}), ≤ ${p.triangles.max} triangles (budget ${BUDGET.triangles})`);
        } else {
          const painted = Object.values(p.paint).reduce((a, x) => a + x.count, 0);
          ok(painted === 0, `${dev.tag} ${start} ${cam}: the displays are not painted outside the seat (${painted} paints; displays stage p95 ${r1(p.p95.displays, 100)} ms: the throttle's own pauses)`);
        }
        ok(p.world.maxFrameBuilds <= 1, `${dev.tag} ${start} ${cam}: at most ${p.world.maxFrameBuilds} terrain chunk built in one frame after the first`);
        if (start === 'lineup') await pg.screenshot({ path: path.join(SHOTS, `perf-${dev.tag.split(' ')[0]}-${cam}.png`) });
      }
      await ev(pg, () => window.__flight.flight.cycleCamera());   // back in the seat
      await throttle(pg, 1);
      if (dev.query === '&perf=1') {
        // the measures are cleared each time the HUD is written (every 500 ms): wait for a frame's
        const read = () => { const h = document.querySelector('.fl-perf'); return { shown: !!h && !!h.textContent, text: h ? h.textContent : '', measures: performance.getEntriesByType('measure').filter((m) => m.name.startsWith('fl:')).map((m) => m.name), on: window.__flight.perf().on }; };
        const hud = await pg.waitForFunction((src) => { const r = (0, eval)(src)(); return r.measures.includes('fl:sim') && r.measures.includes('fl:render') ? r : false; }, `(${read})`, { timeout: 10000 })
          .then((h) => h.jsonValue(), () => ev(pg, read));
        ok(hud.on && hud.shown && /p95/.test(hud.text) && /dpr/.test(hud.text) && hud.measures.includes('fl:sim') && hud.measures.includes('fl:render'),
          `${dev.tag} ${start} ?perf=1: the HUD («${hud.text.split('\n').slice(1, 3).join(' | ')}») and ${hud.measures.length} User Timing measures (${[...new Set(hud.measures)].join(', ')})`);
      } else {
        const none = await ev(pg, () => ({ hud: !!document.querySelector('.fl-perf'), measures: performance.getEntriesByType('measure').filter((m) => m.name.startsWith('fl:')).length, on: window.__flight.perf().on }));
        ok(!none.on && !none.hud && none.measures === 0, `${dev.tag} ${start} without ?perf=1: no HUD, no User Timing measure`);
      }
      {
        const g = await ev(pg, () => window.__flight.perf());
        ok(g.cap === 1.5 && g.dprNow === 1 && g.gov.drops >= 1, `${dev.tag} ${start}: the adaptive pixel ratio ${g.cap} → ${g.dprNow} after frames over 22 ms (${g.gov.drops} drop(s), interval p50 ${r1(g.interval.p50)} ms)`);
        // at rest the picture is as sharp as the screen (ق246), and the flight's own ratio comes back with it
        const rest = await ev(pg, async () => { const F = window.__flight, wait = (ms) => new Promise((r) => setTimeout(r, ms)), at = async (want) => { for (let i = 0; i < 60 && F.perf().dprNow !== want; i++) await wait(100); return F.perf().dprNow; };
          for (let i = 0; i < 4 && F.flight.extcam.mode !== 'cockpit'; i++) F.flight.cycleCamera(); window.__sim.pause(); const still = await at(2); window.__sim.resume(); return [still, await at(1)]; });
        ok(rest[0] === 2 && rest[1] === 1, `${dev.tag} ${start}: paused, the picture is drawn at ${rest[0]} pixels per point, and at ${rest[1]} when the flight goes on`);
      }
      await ev(pg, () => window.__flight.leave());
      await pg.waitForFunction('window.__flight.screen === "start"', null, { timeout: 15000 });
    }
    ok(!pg._errs.length, `${dev.tag}: no console or page error ${pg._errs.slice(0, 3).join(' | ')}`);
    ok(!pg._far.length, `${dev.tag}: no request to another host ${pg._far.slice(0, 3).join(' ')}`);
    await pg.context().close();
  }

  if (OUT) fs.writeFileSync(OUT, JSON.stringify(report, null, 1));
  await b.close(); srv.close();
  oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  if (overs.length) console.log(`OVER BUDGET (sim + displays JS p95 in a 60 fps frame > ${BUDGET.simDisplaysMs} ms, reported, not failed): ${overs.join('; ')}`);
  console.log('Frame times above are SwiftShader (software GL, software 2D canvas) under a 4x CPU slow-down: NOT GPU numbers.');
  console.log(fails.length ? `FLIGHT PERF FAILED: ${fails.length}` : `FLIGHT PERF OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x)); for (const m of LAST_ERRS) console.log('page error:', m); console.error(e); process.exit(1); });
