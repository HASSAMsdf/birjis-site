// A whole left circuit flown by the page's own loop (Phase 5, W11; decision ق148 «إضافة C2»): from the «lineup» start on
// runway 27 the take-off, the climb, the crosswind and downwind legs at the pattern altitude, the base, the final on the PAPI, the
// landing and the stop on the runway. The pilot is a script this test injects into the page: tests/sim/lib/pilot.mjs bundled
// as it is (esbuild, an IIFE) and the circuit of tests/sim/lib/cold_flight.mjs ported to the page (the same method constants),
// reading window.__sim.state() and moving the controls through window.__sim.input() only. Nothing of it is in the product.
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
const { SOLO } = require('./lib/ck_page.cjs');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const OUT = process.env.FLIGHT_CIRCUIT_JSON || '';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
const FT = 0.3048;
const PATTERN_TOL_FT = 100;     // the task's pattern-altitude tolerance (the ACS's ±100 ft for altitude in the pattern)
const STOP_KT = 0.5;            // method: stopped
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

// ------------------------------------------------------------------------------------------------ the script in the page
// The circuit of tests/sim/lib/cold_flight.mjs from the line-up on: its constants and laws, on the page's hook. C = the
// numbers from the test (world.json, the airframe, the values through the page's own P).
function circuitScript(C) {
  const { createPilot, tailStrikeDeg } = window.__pilotLib;
  const P = window.__flight.P, sim = window.__sim, DEG = Math.PI / 180;
  const HC = C.CTL_EVERY * C.STEP;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const XAIM = C.THR[0] - C.AIM_M;
  const kcasOf = ([kias, flaps]) => P.kcasFromKias(kias, flaps);
  const lo = P.v('spd.approach_flaps_full')[0], hi = P.v('spd.approach_flaps_full')[1];
  const CIRCUIT = { climb: [P.v('spd.vy_sl'), 0], pattern: [C.PATTERN_KIAS, 0], abeam: C.ABEAM, base: C.BASE, final: [(lo + hi) / 2, P.v('flaps.max_deg')] };
  const TH_STRIKE = tailStrikeDeg(C.af);
  const pilot = createPilot({ kcas: C.PILOT_KCAS0 });
  let st = sim.state();
  // the flight model as the pilot reads it (fdm.sens(), fdm.env(), fdm.af), from the hook's state
  const fdm = {
    af: C.af,
    sens: () => ({ w_b: [st.p_dps * DEG, st.q_dps * DEG, st.r_dps * DEG], pitch_deg: st.pitch, roll_deg: st.roll, hdg_deg: st.hdg, onGround: st.onGround,
      kcas: st.kcas, f_b: [0, -(st.slip * C.G0) / C.BALL_K, 0] }),
    env: () => ({ x_m: st.x_m, z_m: st.z_m, agl_ft: st.agl_ft, msl_ft: st.msl_ft, vs_fpm: st.vs_fpm, gs_kt: st.gs_kt, kcas: st.kcas, hdg_deg: st.hdg }),
  };
  const S = { phase: 'takeoff', t0: st.t, thrI: 0, rot: false, thCmd: 0, mark: {}, slow: null, td: null, liftoff: null, events: [], log: [{ name: 'takeoff', t: st.t }],
    dw: { n: 0, maxDev: 0, minFt: Infinity, maxFt: -Infinity }, abeam: null, stop: null, crash: null, done: false };
  const inp = {};   // what this tick sets (one __sim.input call)
  const yoke = (el, ail) => { inp.yoke = [el, ail]; };
  const pedals = (r, bl, br) => { inp.pedals = [r, bl, br]; };
  const thr = (x) => { inp.throttle = x; };
  const flaps = (d) => { inp.flaps = d; };
  const kias = () => P.kiasFromKcas(st.kcas, st.flaps_deg);
  const tIn = () => st.t - S.t0;
  const once = (k) => (S.mark[k] ? false : (S.mark[k] = true));
  function go(name) { S.phase = name; S.t0 = st.t; S.mark = {}; S.log.push({ name, t: st.t }); }
  function slowTo(goal) { S.slow = { cmd: st.kcas, goal }; }
  function fly(power) {
    const c = pilot.step(HC, fdm);
    yoke(c.elevator, c.aileron); pedals(c.rudder, 0, 0);
    if (power === 'full') thr(1);
    else if (power === 'idle') thr(0);
    else {
      const err = power - st.vs_fpm;
      S.thrI = clamp(S.thrI + 0.00005 * err * HC, 0.05, 0.9);
      thr(clamp(S.thrI + 0.00025 * err, 0, 1));
    }
  }
  const pathAgl = (distM) => Math.min((C.TPA - C.ELEV) * C.FT, distM * Math.tan(C.GLIDE_DEG * DEG)) / C.FT;
  function vsFor(distM, gsKt) {
    const hc = pathAgl(distM), h = st.msl_ft - C.ELEV;
    const slope = hc < C.TPA - C.ELEV ? -gsKt * 101.27 * Math.tan(C.GLIDE_DEG * DEG) : 0;
    return clamp(slope + 2 * (hc - h), -900, 700);
  }
  const PH = {
    takeoff() {
      thr(1);
      if (once('setup')) { flaps(0); inp.park = 'OFF'; pilot.set({ kcas: kcasOf(CIRCUIT.climb), rwy: { thr: C.THR, hdg_deg: C.HDG }, hdg_deg: undefined, flare_ft: 0 }); }
      if (!S.mark.air) {
        const c = pilot.step(HC, fdm);
        pedals(c.rudder, 0, 0);
        if (!S.rot && kias() >= P.v('spd.rotate')) { S.rot = true; S.thCmd = st.pitch; }
        if (S.rot) S.thCmd = Math.min(C.ROT_DEG, S.thCmd + C.ROT_DPS * HC);
        const q = st.q_dps * DEG;
        const el = S.rot ? clamp(C.ROLL_ELEV + 0.15 * (S.thCmd - st.pitch) - 6 * q, -1, 1) : clamp(0.15 * (2 - st.pitch) - 6 * q, -1, C.ROLL_ELEV);
        yoke(el, c.aileron);
        if (!st.onGround && st.agl_ft > 5 && once('air')) pilot.set({ pitch_ref_deg: st.pitch });
        return;
      }
      fly('full');
      if (st.agl_ft >= C.XWIND_AGL_FT) { pilot.set({ rwy: null, hdg_deg: 180 }); go('crosswind'); }
    },
    crosswind() {
      if (st.msl_ft < C.TPA - 60) fly('full');
      else { if (once('lvl')) { pilot.set({ kcas: kcasOf(CIRCUIT.pattern) }); S.thrI = C.LEVEL_THR0; } fly(vsFor(1e9, st.gs_kt)); }
      if (st.z_m >= C.DOWNWIND_Z_M - 250) { pilot.set({ hdg_deg: 90 }); go('downwind'); }
    },
    downwind() {
      const xb = C.THR[0] + C.BASE_PAST_M;
      if (st.msl_ft < C.TPA - 60 && !S.mark.lvl) fly('full');
      else {
        if (once('lvl')) { pilot.set({ kcas: kcasOf(CIRCUIT.pattern) }); if (S.thrI < 0.3) S.thrI = C.LEVEL_THR0; }
        if (st.x_m >= C.THR[0] && once('abeam')) {
          flaps(CIRCUIT.abeam[1]); slowTo(kcasOf(CIRCUIT.abeam));
          S.abeam = { msl_ft: st.msl_ft, kias: kias(), z_m: st.z_m, t: st.t };
        }
        const dist = (xb - st.x_m) + st.z_m + (xb - XAIM);
        fly(vsFor(dist, st.gs_kt));
      }
      if (st.x_m >= xb - 200) { pilot.set({ hdg_deg: 0 }); flaps(CIRCUIT.base[1]); slowTo(kcasOf(CIRCUIT.base)); go('base'); }
    },
    base() {
      fly(vsFor(st.z_m + (st.x_m - XAIM), st.gs_kt));
      if (st.z_m <= C.FINAL_Z_M) {
        flaps(CIRCUIT.final[1]);
        pilot.set({ rwy: { thr: C.THR, hdg_deg: C.HDG }, flare_ft: 20, tau_s: 3 }); slowTo(kcasOf(CIRCUIT.final));
        go('final');
      }
    },
    final() {
      if (st.agl_ft < 20 || S.mark.idle) { S.mark.idle = true; fly('idle'); }
      else fly(vsFor(Math.hypot(st.x_m - XAIM, st.z_m - C.THR[1]), st.gs_kt));
      if (S.td) go('rollout');
    },
    // on the wheels: idle, the attitude held while the nose comes down, then the toe brakes to a stop on the runway
    rollout() {
      const c = pilot.step(HC, fdm);
      thr(0);
      const brake = tIn() > 2 ? C.BRAKE : 0;
      yoke(tIn() > 2 ? 0 : c.elevator, c.aileron);
      pedals(c.rudder, brake, brake);
      if (st.gs_kt < C.STOP_KT && tIn() > 3) { inp.park = 'SET'; pedals(0, 0, 0); S.stop = { x_m: st.x_m, z_m: st.z_m, hdg: st.hdg, t: st.t }; S.done = true; go('stopped'); }
    },
    stopped() {},
  };
  function tick() {
    st = sim.state();
    for (const k of Object.keys(inp)) delete inp[k];
    PH[S.phase]();
    if (S.slow && S.slow.cmd > S.slow.goal) { S.slow.cmd = Math.max(S.slow.goal, S.slow.cmd - C.SLOW_KT_S * HC); pilot.set({ kcas: S.slow.cmd }); }
    sim.input(inp);
    sim.step(C.CTL_EVERY);
    for (const e of sim.events()) {
      S.events.push(e);
      if (e.kind === 'liftoff' && !S.liftoff) S.liftoff = { t: e.t, kias: kias(), x_m: st.x_m };
      if (e.kind === 'touchdown' && !S.td) S.td = { ...e };
    }
    st = sim.state();
    if (st.crashed && !S.crash) { S.crash = st.crashed; S.done = true; }
    // the downwind's altitude, from the level-off to abeam the threshold
    if (S.phase === 'downwind' && S.mark.lvl && !S.abeam) {
      const d = st.msl_ft - C.TPA;
      S.dw.n++; S.dw.maxDev = Math.max(S.dw.maxDev, Math.abs(d)); S.dw.minFt = Math.min(S.dw.minFt, st.msl_ft); S.dw.maxFt = Math.max(S.dw.maxFt, st.msl_ft);
    }
  }
  // run up to n control ticks; stops early at a phase change or the end
  function run(n) {
    const from = S.phase;
    for (let i = 0; i < n && !S.done && S.phase === from; i++) tick();
    return { phase: S.phase, done: S.done, t: st.t, hdg: st.hdg, agl_ft: st.agl_ft, msl_ft: st.msl_ft, kias: kias(), x_m: st.x_m, z_m: st.z_m, gs_kt: st.gs_kt, crash: S.crash };
  }
  window.__circuit = { run, get S() { return S; }, thStrike: TH_STRIKE };
  return true;
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  // the Node side: world.json, the runway's painted touchdown zone, the airframe's contacts, the pilot bundle
  const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/world.json'), 'utf8'));
  const { runwayLayout } = await import(path.join(ROOT, 'sim/markings.js'));
  const { flightData, createColdFlight, CTL_EVERY } = await import(path.join(ROOT, 'tests/sim/lib/cold_flight.mjs'));
  const { STEP } = await import(path.join(ROOT, 'sim/loop.js'));
  const APT = world.airports[0], RWY = APT.runways[0], END27 = RWY.ends.find((e) => e.id === '27');
  const L27 = runwayLayout(RWY, world.standards).ends.find((e) => e.id === '27');
  const tdzEnd_ft = Math.max(...L27.tdz.groups.map((g) => g.at_ft)) + L27.tdz.bar_len_ft;
  const laneHalf_m = (L27.tdz.inner_ft / 2) * FT;
  const D = flightData();
  const cf = createColdFlight({ values: D.values, data: D.data });
  const af = { contacts: cf.fdm.af.contacts.filter((c) => ['tail', 'main_l', 'main_r'].includes(c.id)).map((c) => ({ id: c.id, pos_s: c.pos_s.slice(), radius: c.radius })) };
  const ml = af.contacts.find((c) => c.id === 'main_l'), mr = af.contacts.find((c) => c.id === 'main_r');
  const halfTrack_m = Math.abs(ml.pos_s[1] - mr.pos_s[1]) / 2;
  const esbuild = require(path.join(ROOT, 'node_modules/esbuild'));
  const lib = esbuild.buildSync({ entryPoints: [path.join(ROOT, 'tests/sim/lib/pilot.mjs')], bundle: true, format: 'iife', globalName: '__pilotLib', write: false, logLevel: 'silent' }).outputFiles[0].text;
  // the cold flight's method constants (tests/sim/lib/cold_flight.mjs), the values the page reads itself (P)
  const CFG = { CTL_EVERY, STEP, FT, G0: 9.80665, BALL_K: cf.P.v('airdata.ball_k'), af,
    THR: END27.thr, HDG: END27.hdg, ELEV: APT.elev_ft, TPA: APT.tpa_ft,
    GLIDE_DEG: 3, AIM_M: 300, XWIND_AGL_FT: 500, DOWNWIND_Z_M: 900, BASE_PAST_M: 2500, FINAL_Z_M: 450,
    ROLL_ELEV: 0.25, ROT_DEG: 10, ROT_DPS: 3, PATTERN_KIAS: 85, ABEAM: [75, 10], BASE: [70, 20], PILOT_KCAS0: 70, LEVEL_THR0: 0.55, SLOW_KT_S: 1,
    BRAKE: 0.45, STOP_KT };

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
