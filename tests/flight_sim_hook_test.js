// window.__sim on the live cockpit /c172/flight/ in Chromium (SwiftShader): sim/hook.js on the page's own loop (F14, decisions
// ق115–ق117; tests/sim/hook.test.mjs drives the same object in Node). At 1280x800 (mouse) and 390x844 (phone, touch):
//   - the start screen: __sim throws (no aircraft), __flight.env is a copy of the parked environment
//   - the cockpit screen: the aircraft stands at the parking spot with the chocks in, the loop steps it in real time; every
//     __sim method (pause, resume, paused, step, state, setState, teleport, trim, airStart, input, wind, seed, chocks, events,
//     serialize, restore) and its errors
//   - __flight.env is a copy of the env the loop handed to sys.step (a spy on sys.step)
//   - the displays' air and standby values come from the air data (sim/airdata.js): the PFD's airspeed, altitude, vertical speed,
//     slip, turn rate and AoA are the hook's (the same step), a rudder push moves the slip ball, the ramp altimeter reads the
//     static port's height
//   - pause/step determinism in the page: a snapshot, 600 steps, the snapshot again, 600 steps: the same bits; Node's sim modules
//     from that snapshot fly the same flight within 1e-9 (not the same bits: the two V8s' Math.cos/exp/atan2/asin differ by an ulp)
//   - the air start (sys.air_start) trimmed by sim/trim.js flies level hands-off for 30 s, read on what the PFD is handed every
//     half second and on what it draws (the fillText of its canvas), then in real time
//   - a cold start through the cockpit's controls, then the chocks hold the aircraft at the run-up RPM (engine.runup_rpm) with the
//     parking brake off; without them it rolls
//   - the 2017-2022 panel: the loop takes the new systems, the hook goes on
//   - no console error and no page error
// Stubs: /api/auth/me (a visitor), /api/progress. usage: node tests/flight_sim_hook_test.js  (FLIGHT_SHOTS=<dir> keeps the shots)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const W = J('data/world.json'), APT = W.airports[0], PK = APT.parking[0], VALUES = J('data/c172s-training-values.json').values;
const NM = 1852, FT = 0.3048;
const oks = [], fails = [];
const ok = (c, m) => (c ? oks : fails).push(m);
const r1 = (x, k = 10) => Math.round(x * k) / k;
let LAST_ERRS = [];   // the console errors of the page open when something throws (printed with the stack)
const { SOLO, PAID_ME, go, cold } = require('./lib/ck_page.cjs');
const imp = (f) => import(pathToFileURL(path.join(ROOT, f)).href);

// Node's twin of the page's loop (the parts site/v2/flight/main.js builds, without the DOM): the same sim modules, the same data
async function nodeTwin(variant) {
  const [{ makeParams }, { createLoop }, { createSimHook }, { createSystems }, { createFdm }, { createAirdata }, { createAutopilot }, { createGround }, { createNav }] = await Promise.all(
    ['sim/params.js', 'sim/loop.js', 'sim/hook.js', 'sim/systems.js', 'sim/fdm.js', 'sim/airdata.js', 'sim/autopilot.js', 'sim/ground.js', 'sim/nav.js'].map(imp));
  const P = makeParams(J('data/c172s-training-values.json')), CONTROLS = J('data/cockpit-controls.json'), AV = J('data/avionics.json');
  const makeSys = (start, env) => createSystems(P, { controls: CONTROLS, variant, seed: 1, start, env, avionics: AV, world: W });
  const fdm = createFdm(P, { ground: createGround(W, createNav(W)), world: W, state: { x_m: PK.pos[0], z_m: PK.pos[1], hdg_deg: PK.hdg, onGround: true } });
  const loop = createLoop({ P, sys: makeSys('cold'), fdm, airdata: createAirdata(P), autopilot: createAutopilot(P) });
  return createSimHook({ P, loop, world: W, makeSys });
}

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

  async function open(o) {
    const ctx = await b.newContext({ viewport: { width: o.w, height: o.h }, isMobile: !!o.touch, hasTouch: !!o.touch, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const pg = await ctx.newPage();
    pg._errs = []; LAST_ERRS = pg._errs;
    pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PAID_ME) }));   // the loop flies in «طيران», which needs the code
    await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
    await pg.route('**/api/cockpit/1', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"modes":null,"facts":{}}' }));
    await pg.goto(U + SOLO);
    await pg.waitForFunction('window.__flight && window.__sim && document.querySelector("[data-enter]")', null, { timeout: 30000 });
    return pg;
  }
  const ev = (pg, f, a) => pg.evaluate(f, a);
  // a call that must throw: its message, or null when it did not
  const throws = (pg, src) => pg.evaluate((s) => { try { (0, eval)(s); return null; } catch (e) { return String(e && e.message); } }, src);

  // ================================================================ desktop: every method, the determinism, the air start, the chocks
  {
    const tag = '1280x800';
    const pg = await open({ w: 1280, h: 800 });
    // ---- the start screen
    const t0 = await throws(pg, 'window.__sim.state()');
    const env0 = await ev(pg, () => { const a = window.__flight.env; a.x_m = 12345; const b2 = window.__flight.env; return { a: a.x_m, b: b2.x_m, onGround: b2.onGround, hdg: b2.hdg_deg }; });
    ok(t0 && /not open/.test(t0) && env0.b !== 12345 && env0.onGround === true, `${tag} start screen: __sim throws (${t0}), __flight.env is a copy of the parked environment ${JSON.stringify(env0)}`);

    await pg.click('[data-enter]');
    await pg.waitForFunction('window.__flight.ready', null, { timeout: 60000 });
    // ---- the first opening holds the aircraft: its systems live, its flight model stands (sim/loop.js hold)
    const h0 = await ev(pg, () => ({ ck: window.__ck.state(), s: window.__sim.state(), sys: window.__flight.sys.out.t }));
    await pg.waitForTimeout(700);
    const h1 = await ev(pg, () => ({ s: window.__sim.state(), sys: window.__flight.sys.out.t }));
    ok(h0.ck.view === 'explore' && h0.ck.start === 'lineup' && h0.ck.held && h1.s.t === h0.s.t && h1.s.x_m === h0.s.x_m && h1.sys > h0.sys,
      `${tag} first opening: ${JSON.stringify(h0.ck)}; in 0.7 s the flight model stands (t ${r1(h1.s.t, 100)}) and the systems run (${r1(h0.sys, 100)} -> ${r1(h1.sys, 100)} s)`);
    await cold(pg, 'fly');
    await pg.waitForTimeout(400);
    // ---- the live aircraft on the ramp, stepped in real time
    const s0 = await ev(pg, () => window.__sim.state());
    await pg.waitForTimeout(700);
    const s1 = await ev(pg, () => window.__sim.state());
    ok(Math.abs(s0.x_m - PK.pos[0]) < 0.05 && Math.abs(s0.z_m - PK.pos[1]) < 0.05 && s0.onGround && s0.chocks === false && s0.paused === false && s0.seed === 1 && !s0.crashed,
      `${tag} cockpit: the aircraft at ${PK.id} (${r1(s0.x_m, 100)}, ${r1(s0.z_m, 100)}) on the ground, the chocks out, running, seed ${s0.seed}`);
    ok(s1.steps > s0.steps && s1.t > s0.t, `${tag} cockpit: the loop steps in real time (${s0.steps} -> ${s1.steps} steps in 0.7 s of wall time)`);
    ok(Math.abs(s0.hdg - PK.hdg) < 0.5 || Math.abs(s0.hdg - PK.hdg) > 359.5, `${tag} cockpit: heading ${r1(s0.hdg, 100)} at the spot's ${PK.hdg}`);
    ok(s0.wheels.length === 3 && s0.wheels.every((w) => w.load_n > 0), `${tag} cockpit: three wheels carrying the weight ${JSON.stringify(s0.wheels.map((w) => [w.id, Math.round(w.load_n)]))}`);

    // ---- pause and step
    const p1 = await ev(pg, () => { window.__sim.pause(); return window.__sim.state(); });
    await pg.waitForTimeout(500);
    const p2 = await ev(pg, () => ({ s: window.__sim.state(), paused: window.__sim.paused }));
    ok(p1.paused && p2.paused && p2.s.steps === p1.steps && p2.s.t === p1.t, `${tag} pause: no step in 0.5 s of wall time (${p1.steps} -> ${p2.s.steps}), paused ${p2.paused}`);
    const st = await ev(pg, () => window.__sim.step(120));
    ok(st.steps === p1.steps + 120 && Math.abs(st.t - p1.t - 1) < 1e-9, `${tag} step(120): ${st.steps - p1.steps} steps, ${r1(st.t - p1.t, 1e6)} s`);
    const e1 = await throws(pg, 'window.__sim.step(0)'), e2 = await throws(pg, 'window.__sim.step(1e9)');
    await ev(pg, () => window.__sim.resume());
    const e3 = await throws(pg, 'window.__sim.step(1)');
    const rs = await ev(pg, () => window.__sim.paused);
    ok(/step\(n\) takes/.test(e1 || '') && /step\(n\) takes/.test(e2 || '') && /pause\(\) before step/.test(e3 || '') && rs === false,
      `${tag} step(n): 0 and 1e9 refused, refused while running; resume() runs again (${e1} | ${e3})`);

    // ---- __flight.env: a copy of the env handed to sys.step
    const envSpy = await ev(pg, () => {
      window.__sim.pause();
      const s = window.__flight.sys, f0 = s.step;
      let seen = null;
      s.step = function (h, e) { seen = JSON.parse(JSON.stringify(e)); return f0.call(this, h, e); };
      window.__sim.step(1);
      s.step = f0;
      const a = window.__flight.env; a.tas_ms = -1;
      const b2 = window.__flight.env;
      const same = JSON.stringify(b2) === JSON.stringify(seen);
      return { same, copy: b2.tas_ms !== -1, keys: Object.keys(seen).length, has: ['ias_kt', 'vs_fpm', 'palt_ft', 'ap_elev', 'ap_ail', 'ap_trim', 'rho', 'onGround'].filter((k) => !(k in seen)) };
    });
    ok(envSpy.same && envSpy.copy && !envSpy.has.length, `${tag} __flight.env: a copy of the env handed to sys.step (${envSpy.keys} keys; missing ${JSON.stringify(envSpy.has)})`);

    // ---- the displays read the air data (the same step as the hook's state)
    const ramp = await ev(pg, () => { const v = window.__flight.view(), s = window.__sim.state(); return { v: v.air, sb: v.sb, s, baro: window.__flight.sys.out.nav.baro_inhg }; });
    ok(ramp.v.ias_kt === ramp.s.kias && ramp.v.slip === ramp.s.slip && ramp.v.turn_dps === ramp.s.turn_dps && ramp.v.aoa === ramp.s.aoa,
      `${tag} the PFD's airspeed, slip, turn rate and AoA are the air data's (IAS ${r1(ramp.v.ias_kt, 100)} KIAS, AoA ${r1(ramp.v.aoa, 100)})`);
    // the altimeters at the field's QNH read the static port's height above the sea (decision ق117: field elevation + the height of
    // the CG standing on its wheels, ~4 ft; the old check wanted the field elevation itself)
    ok(Math.abs(ramp.v.alt_ft - ramp.s.msl_ft) < 0.5 && Math.abs(ramp.sb.alt_ft - ramp.s.msl_ft) < 0.5 && ramp.s.msl_ft - APT.elev_ft > 2 && ramp.s.msl_ft - APT.elev_ft < 6,
      `${tag} ramp altimeters: PFD ${r1(ramp.v.alt_ft)} ft, standby ${r1(ramp.sb.alt_ft)} ft, the static port at ${r1(ramp.s.msl_ft)} ft (field ${APT.elev_ft}, baro ${ramp.baro})`);

    // ---- determinism in the page: the snapshot, 600 steps, the snapshot again, 600 steps
    const det = await ev(pg, () => {
      window.__sim.airStart(); window.__sim.pause();
      window.__sim.wind({ dir: 250, kt: 12, turb: 2 });
      window.__sim.input({ yoke: [0.05, 0.1] });
      const snap = window.__sim.serialize();
      const a = window.__sim.step(600);
      const r = window.__sim.restore(snap);
      const b2 = window.__sim.step(600);
      const strip = (o) => JSON.stringify({ ...o, steps: 0, paused: 0 });
      return { same: strip(a) === strip(b2), rSteps: r.steps, a, snap: JSON.stringify(snap), bytes: JSON.stringify(snap).length };
    });
    ok(det.same && det.rSteps === 0, `${tag} serialize, 600 steps, restore, 600 steps: the same bits (turbulence 2, the yoke rolled; ${det.bytes} bytes of snapshot)`);
    // the same snapshot in Node's sim modules: the same flight, but not the same bits (decision ق117): Chromium's Math.cos, exp,
    // atan2 and asin round some arguments one ulp away from Node 22's (another V8), so a replay is bit for bit within one engine
    // only; across the two the 600 steps drift by ~1e-13
    {
      const twin = await nodeTwin('2023+');
      twin.restore(JSON.parse(det.snap));
      twin.pause();
      const n = twin.step(600);
      let worst = 0, nDiff = 0;
      for (const k of Object.keys(n)) {
        if (k === 'steps' || typeof n[k] !== 'number') continue;
        const d = Math.abs(n[k] - det.a[k]) / Math.max(1, Math.abs(n[k]));
        if (d > 0) nDiff++;
        worst = Math.max(worst, d);
      }
      ok(worst < 1e-9 && n.onGround === det.a.onGround && JSON.stringify(n.wheels) === JSON.stringify(det.a.wheels),
        `${tag} the page's 600 steps from that snapshot = Node's sim modules from it within ${worst.toExponential(1)} (relative; ${nDiff} numbers not bit-equal: the engines' Math library)`);
    }

    // ---- the air start: trimmed by sim/trim.js, level hands-off for 30 s on the PFD
    const as = await ev(pg, () => {
      window.__sim.wind({ dir: 0, kt: 0, turb: 0 });
      const r = window.__sim.airStart();
      window.__sim.pause();
      // no air data yet (no step since the trim): the displays take the flight model's airspeed and height
      const f0 = window.__flight.view().air, sf = window.__sim.state();
      const fb = { ias: f0.ias_kt, alt: f0.alt_ft, hdg: f0.hdg_deg, kias: sf.kias };
      window.__sim.step(1);
      const P = window.__flight.P, v0 = window.__flight.view().air, s0 = window.__sim.state();
      const o = window.__flight.sys.out;
      const max = { alt: 0, vs: 0, ias: 0, roll: 0, hdg: 0, sbIas: 0, sbAlt: 0 };
      for (let i = 0; i < 60; i++) {
        window.__sim.step(60);
        const v = window.__flight.view(), a = v.air;
        max.alt = Math.max(max.alt, Math.abs(a.alt_ft - v0.alt_ft)); max.vs = Math.max(max.vs, Math.abs(a.vs_fpm));
        max.ias = Math.max(max.ias, Math.abs(a.ias_kt - v0.ias_kt)); max.roll = Math.max(max.roll, Math.abs(a.roll_deg));
        max.hdg = Math.max(max.hdg, Math.abs(a.hdg_deg - v0.hdg_deg));
        max.sbIas = Math.max(max.sbIas, Math.abs(v.sb.ias_kt - a.ias_kt)); max.sbAlt = Math.max(max.sbAlt, Math.abs(v.sb.alt_ft - a.alt_ft));
      }
      const s1 = window.__sim.state();
      return { fb, ok: r.ok, why: r.why, rpm: r.eng.rpm, ctl: r.ctl, row: P.v('sys.air_start'), v0, s0: { alt: s0.alt_ft, ktas: s0.ktas, onGround: s0.onGround, chocks: s0.chocks, running: o.eng.running, ap: !!(o.ap && o.ap.engaged) },
        max, dt: s1.t - s0.t, end: { alt: s1.alt_ft, kias: s1.kias, rpm: s1.rpm }, sw: { yoke: window.__flight.sys.sw['ctl.yoke'], trim: window.__flight.sys.sw['ctl.trim'], park: window.__flight.sys.sw['ctl.park'] } };
    });
    ok(as.ok && Math.abs(as.s0.alt - as.row[0]) < 1 && Math.abs(as.s0.ktas - as.row[1]) < 0.5 && !as.s0.onGround && !as.s0.chocks && as.s0.running && !as.s0.ap,
      `${tag} airStart(): trimmed (${as.why || 'ok'}) at ${r1(as.s0.alt)} ft, ${r1(as.s0.ktas)} KTAS, the engine running at ${r1(as.rpm)} RPM (the row's RPM ${as.row[2]}), the chocks off, no autopilot`);
    ok(as.sw.yoke && as.sw.yoke[0] === 0 && Math.abs(as.sw.trim - as.ctl.trim) < 1e-12 && as.sw.park === 'OFF',
      `${tag} airStart(): hands-off in pitch (yoke ${JSON.stringify(as.sw.yoke)}), the trim wheel at the trim's ${r1(as.ctl.trim, 1e4)}, the parking brake off`);
    ok(Math.abs(as.dt - 30) < 1e-9 && as.max.alt <= 10 && as.max.vs <= 50 && as.max.ias <= 1 && as.max.roll <= 1 && as.max.hdg <= 1,
      `${tag} air start hands-off 30 s, on the PFD every 0.5 s: altitude ±${r1(as.max.alt, 100)} ft, VS ≤ ${r1(as.max.vs, 100)} fpm, IAS ±${r1(as.max.ias, 100)} kt, roll ≤ ${r1(as.max.roll, 1000)}°, heading ±${r1(as.max.hdg, 1000)}°`);
    ok(Math.abs(as.fb.ias - as.v0.ias_kt) < 0.5 && Math.abs(as.fb.alt - as.v0.alt_ft) < 2 && Math.abs(as.fb.hdg - as.v0.hdg_deg) < 0.01,
      `${tag} air start, before its first step: the PFD shows the flight model's ${r1(as.fb.ias)} KIAS, ${r1(as.fb.alt)} ft, heading ${r1(as.fb.hdg)} (the air data's after one step: ${r1(as.v0.ias_kt)} KIAS, ${r1(as.v0.alt_ft)} ft)`);
    ok(as.max.sbIas <= 1 && as.max.sbAlt <= 20, `${tag} air start: the standby instruments with the PFD (IAS ±${r1(as.max.sbIas, 100)} kt, altitude ±${r1(as.max.sbAlt, 100)} ft)`);
    // in real time now, and what the PFD draws (its canvas's fillText)
    await ev(pg, () => {
      const p = CanvasRenderingContext2D.prototype, ft = p.fillText; window.__pfdTxt = new Set(); window.__ft0 = ft;
      p.fillText = function (s, ...a) { if (this.canvas === window.__flight.displays.pfd) window.__pfdTxt.add(String(s)); return ft.call(this, s, ...a); };
      window.__flight.displays.invalidate(); window.__sim.resume();
    });
    await pg.waitForTimeout(2500);
    const rt = await ev(pg, () => {
      const r = { s: window.__sim.state(), air: window.__flight.view().air, words: [...window.__pfdTxt], pw: window.__flight.view().power.pfd, phase: window.__flight.sys.out.av.pfd.phase };
      CanvasRenderingContext2D.prototype.fillText = window.__ft0;   // the spy off (the PFD canvas goes with the screen)
      return r;
    });
    ok(rt.s.steps > 120 && !rt.s.paused && Math.abs(rt.s.alt_ft - as.end.alt) < 10 && Math.abs(rt.air.vs_fpm) < 50, `${tag} air start in real time: ${rt.s.steps} steps, still ${r1(rt.s.alt_ft)} ft, VS ${r1(rt.air.vs_fpm)} fpm`);
    const hdgTxt = `${String(Math.round(rt.air.hdg_deg) % 360).padStart(3, '0')}°`, gsTxt = `${Math.round(rt.air.gs_kt)}KT`;
    ok(rt.pw && rt.phase === 'run' && rt.words.includes(hdgTxt) && rt.words.includes(gsTxt) && rt.words.includes('3000'),
      `${tag} the PFD draws the live aircraft: ${hdgTxt}, GS ${gsTxt}, the 3000 mark of the altitude tape (phase ${rt.phase})`);
    await ev(pg, () => window.__flight.camera('pfd')); await pg.waitForTimeout(600);
    await pg.screenshot({ path: path.join(SHOTS, `simhook-airstart-pfd-${tag}.png`) });

    // ---- a rudder push: the slip ball and the turn rate from the air data
    const sl = await ev(pg, () => {
      window.__sim.pause();
      window.__sim.input({ pedals: [0.4, 0, 0] });
      window.__sim.step(360);
      const v = window.__flight.view().air, s = window.__sim.state();
      window.__sim.input({ pedals: [0, 0, 0] });
      return { slip: v.slip, turn: v.turn_dps, sSlip: s.slip, sTurn: s.turn_dps, beta: s.beta_deg };
    });
    ok(Math.abs(sl.slip) > 0.05 && Math.abs(sl.turn) > 0.1 && sl.slip === sl.sSlip && sl.turn === sl.sTurn,
      `${tag} right rudder 3 s: the slip ball ${r1(sl.slip, 1000)}, turn ${r1(sl.turn, 100)}°/s (sideslip ${r1(sl.beta, 100)}°), the air data's`);

    // ---- setState, trim, the teleports, input, wind, seed, chocks, events
    const m = await ev(pg, () => {
      const S = window.__sim, out = {};
      let s = S.setState({ x_m: 100, z_m: -2000, msl_ft: 2500, hdg: 45, kias: 90, onGround: false });
      out.setAir = { x: s.x_m, msl: s.msl_ft, hdg: s.hdg, kias: s.kias, kcas: s.kcas, onGround: s.onGround };
      s = S.setState({ x_m: 0, z_m: 120, hdg: 90, onGround: true });
      out.setGround = { x: s.x_m, z: s.z_m, hdg: s.hdg, onGround: s.onGround, ktas: s.ktas, agl: s.agl_ft };
      const tr = S.trim({ kias: 90, alt_ft: 4500, hdg: 180 });
      s = S.step(1200);
      out.trim = { ok: tr.ok, alt: s.alt_ft, kias: s.kias, vs: s.vs_fpm, hdg: s.hdg };
      s = S.setState({ flaps: 10 });
      out.flaps = s.flaps_deg;
      const t = (n) => { const x = S.teleport(n); return { x: x.x_m, z: x.z_m, msl: x.msl_ft, hdg: x.hdg, onGround: x.onGround, kias: x.kias, flaps: x.flaps_deg }; };
      out.hold = t('hold_27'); out.holdSw = { thr: window.__flight.sys.sw['eng.throttle'], park: window.__flight.sys.sw['ctl.park'], cg_in: S.state().cg_in };
      out.rwy = t('rwy_27'); out.final = t('final_3nm_27');
      s = S.step(1200); out.final10 = { kias: s.kias, vs: s.vs_fpm, msl: s.msl_ft, x: s.x_m };
      out.down = t('downwind_27'); out.other = (() => { const x = S.teleport({ airport: 'XNKL', at: 'ramp' }); return { x: x.x_m, z: x.z_m, onGround: x.onGround }; })();
      out.cruise = t('cruise_3000');
      out.ramp = t('ramp');
      try { S.teleport('moon'); out.moon = null; } catch (e) { out.moon = e.message; }
      const sw = S.input({ throttle: 0.4, mixture: 0.9, park: 'SET', 'lights.nav': 'ON' });
      out.input = { thr: sw['eng.throttle'], mix: sw['eng.mixture'], park: sw['ctl.park'], nav: sw['lights.nav'], pageSw: window.__flight.sys.sw['eng.throttle'] };
      out.wind = S.wind({ dir: 270, kt: 15 });
      S.airStart(); S.pause(); S.wind({ dir: 270, kt: 15, turb: 0 }); s = S.step(240);
      out.windState = { dir: s.wind.dir, kt: s.wind.kt, gs: s.gs_kt, tas: s.ktas, hdg: s.hdg };
      out.seed = [S.seed(), S.seed(7), S.state().seed, S.seed()];
      out.chocks = [S.chocks(true), S.chocks(), S.chocks(false), S.chocks()];
      S.wind({ kt: 0, turb: 0 });
      S.teleport('rwy_27'); S.events();
      S.setState({ agl_ft: 1, onGround: false }); S.step(240);
      out.events = S.events().map((e) => `${e.src}:${e.kind}`); out.events2 = S.events().length;
      try { S.restore({ v: 9 }); out.badRestore = null; } catch (e) { out.badRestore = e.message; }
      S.seed(1);
      return out;
    });
    ok(Math.abs(m.setAir.x - 100) < 1e-6 && Math.abs(m.setAir.msl - 2500) < 1e-6 && Math.abs(m.setAir.hdg - 45) < 1e-6 && !m.setAir.onGround && Math.abs(m.setAir.kias - 90) < 0.6,
      `${tag} setState in the air: ${JSON.stringify(m.setAir, (k, v) => (typeof v === 'number' ? r1(v, 100) : v))}`);
    ok(m.setGround.onGround && Math.abs(m.setGround.x) < 1e-6 && Math.abs(m.setGround.z - 120) < 1e-6 && m.setGround.ktas < 0.01 && Math.abs(m.setGround.agl) < 0.5,
      `${tag} setState on taxiway A: ${JSON.stringify(m.setGround, (k, v) => (typeof v === 'number' ? r1(v, 100) : v))}`);
    ok(m.trim.ok && Math.abs(m.trim.alt - 4500) < 10 && Math.abs(m.trim.kias - 90) < 1 && Math.abs(m.trim.vs) < 50 && Math.abs(m.trim.hdg - 180) < 1,
      `${tag} trim({ kias 90, 4500 ft, heading 180 }) then 10 s: ${r1(m.trim.alt)} ft, ${r1(m.trim.kias)} KIAS, VS ${r1(m.trim.vs)} fpm, heading ${r1(m.trim.hdg)}`);
    ok(Math.abs(m.flaps - 10) < 0.5, `${tag} setState({ flaps: 10 }): the flap motor ran there, ${r1(m.flaps, 100)}°`);
    // hold_27 after the trimmed flight above: standing (throttle closed, parking brake SET), the spinner tip on the line, so the
    // CG cg.datum_x + the CG's arm behind it, south of the line (review F5; the arm a in inches aft of the datum is s_x = −a·IN)
    const hs = APT.hold_short.find((h) => h.rwy === '27');
    const ahead = VALUES.find((r) => r.id === 'cg.datum_x').value + m.holdSw.cg_in * 0.0254;
    ok(m.hold.onGround && Math.abs(m.hold.x - hs.pos[0]) < 0.01 && Math.abs(m.hold.z - (hs.pos[1] + ahead)) < 0.01 && ahead > 1 && ahead < 4 && m.holdSw.thr === 0 && m.holdSw.park === 'SET'
      && m.rwy.onGround && Math.abs(m.rwy.x - 762) < 0.01 && Math.abs(m.rwy.hdg - 270) < 0.01,
      `${tag} teleport hold_27 (${r1(m.hold.x)}, ${r1(m.hold.z)}: the spinner ${r1(ahead, 100)} m ahead on the line, throttle ${m.holdSw.thr}, park ${m.holdSw.park}) and rwy_27 (${r1(m.rwy.x)}, heading ${r1(m.rwy.hdg)}) on the ground`);
    ok(!m.final.onGround && Math.abs(m.final.x - (762 + 3 * NM)) < 0.5 && Math.abs(m.final.hdg - 270) < 0.01 && m.final.flaps === 30 && m.final10.kias >= 59 && m.final10.kias <= 71 && m.final10.vs < -250 && m.final10.vs > -450,
      `${tag} teleport final_3nm_27: ${r1(m.final.msl)} ft, flaps ${m.final.flaps}°, after 10 s ${r1(m.final10.kias)} KIAS, VS ${r1(m.final10.vs)} fpm`);
    ok(!m.down.onGround && Math.abs(m.down.msl - APT.tpa_ft) < 1 && Math.abs(m.down.hdg - 90) < 0.01 && Math.abs(m.other.x - W.airports.find((a) => a.ident === 'XNKL').parking[0].pos[0]) < 0.01 && m.other.onGround,
      `${tag} teleport downwind_27 (${r1(m.down.msl)} ft, heading ${r1(m.down.hdg)}, z ${r1(m.down.z)}) and another airport's ramp`);
    ok(!m.cruise.onGround && Math.abs(m.cruise.msl - 3000) < 50 && m.ramp.onGround && Math.abs(m.ramp.x - PK.pos[0]) < 0.01 && /unknown teleport/.test(m.moon || ''),
      `${tag} teleport cruise_3000 (${r1(m.cruise.msl)} ft) and back to the ramp; an unknown name refused (${m.moon})`);
    ok(m.input.thr === 0.4 && m.input.mix === 0.9 && m.input.park === 'SET' && m.input.nav === 'ON' && m.input.pageSw === 0.4, `${tag} input(): the cockpit's controls moved ${JSON.stringify(m.input)}`);
    // the wind is set at its reference height and grows with height to the top of the boundary layer (sim/wind.js): state().wind
    // is the mean wind at the aircraft
    ok(m.wind.kt === 15 && m.wind.dir_deg === 270 && Math.abs(m.windState.dir - 270) < 0.5 && m.windState.kt >= 15 && Math.abs(m.windState.gs - (m.windState.tas + m.windState.kt)) < 1.5,
      `${tag} wind({ 270°, 15 kt }), heading ${r1(m.windState.hdg)}: ${r1(m.windState.kt)} kt at 3000 ft, GS ${r1(m.windState.gs)} kt for TAS ${r1(m.windState.tas)} (a tail wind)`);
    ok(JSON.stringify(m.seed) === '[1,7,7,7]' && JSON.stringify(m.chocks) === '[true,true,false,false]', `${tag} seed() ${JSON.stringify(m.seed)}, chocks() ${JSON.stringify(m.chocks)}`);
    ok(m.events.includes('fdm:touchdown') && m.events2 === 0 && /version 9/.test(m.badRestore || ''), `${tag} events(): a drop of 1 ft onto 27 gives ${JSON.stringify(m.events)}, drained; restore({ v: 9 }) refused`);
    await ev(pg, () => window.__sim.resume());

    // ---- a cold start through the cockpit's controls, then the run-up against the chocks (the parking brake off)
    await pg.evaluate(() => { window.__flight.leave(); });
    await cold(pg, 'fly');
    const cs = await ev(pg, () => {
      const S = window.__sim, P = window.__flight.P, sys = () => window.__flight.sys, o = () => sys().out;
      S.pause();
      const go = (sec) => S.step(Math.max(1, Math.round(sec * 120)));
      S.chocks(true);   // the page's starts stand without them
      const c0 = { running: o().eng.running, chocks: S.state().chocks, park: sys().sw['ctl.park'] };
      S.input({ throttle: P.v('start.throttle_open_in') / P.v('eng.throttle_travel_in'), mixture: 0 });
      sys().set('elec.stby', 'TEST'); go(P.v('start.stby_test_s')); sys().release('elec.stby'); sys().set('elec.stby', 'ARM'); go(1);
      sys().set('elec.bat', 'ON'); sys().set('elec.alt', 'ON'); sys().set('lights.beacon', 'ON'); go(1);
      sys().set('fuel.pump', 'ON'); S.input({ mixture: 1 }); go(P.v('engine.prime_s')[0]); S.input({ mixture: 0 }); sys().set('fuel.pump', 'OFF');
      sys().set('eng.mags', 'START');
      let k = 0; while (!o().eng.running && k < 150) { go(0.1); k++; }
      S.input({ mixture: 1 }); sys().release('eng.mags'); S.input({ throttle: 0.08 });
      const fired = { running: o().eng.running, crank_s: k / 10, mags: sys().sw['eng.mags'] };
      go(45);
      const warm = { oil: o().eng.oilP, rpm: o().eng.rpm };
      // the run-up: the parking brake off, the throttle for the run-up RPM (the engine model's steady RPM standing still, then the tachometer)
      S.input({ park: 'OFF' });
      const want = P.v('engine.runup_rpm'), rho = window.__flight.env.rho;
      let lo = 0, hi = 1;
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (sys().engine.steadyRpm({ throttle: mid, mixture: 1, rho, tas_ms: 0 }) < want) lo = mid; else hi = mid; }
      S.input({ throttle: (lo + hi) / 2 });
      for (let i = 0; i < 240; i++) { S.input({ throttle: Math.min(1, Math.max(0, sys().sw['eng.throttle'] + 1e-5 * (want - o().eng.rpm))) }); S.step(4); }
      const a = S.state();
      let rmin = 1e9, rmax = 0;
      for (let i = 0; i < 100; i++) { const s = S.step(12); rmin = Math.min(rmin, s.rpm); rmax = Math.max(rmax, s.rpm); }
      const b2 = S.state();
      const held = { moved: Math.hypot(b2.x_m - a.x_m, b2.z_m - a.z_m), rmin, rmax, want, park: sys().sw['ctl.park'], chocks: b2.chocks, gs: b2.gs_kt };
      return { c0, fired, warm, held };
    });
    ok(!cs.c0.running && cs.c0.chocks === true, `cold cockpit: the engine stopped, the chocks in (park ${cs.c0.park})`);
    ok(cs.fired.running && cs.fired.mags === 'BOTH' && cs.warm.oil > 0, `cold start through the controls: fired after ${cs.fired.crank_s} s of cranking, the key back to BOTH, oil ${r1(cs.warm.oil)} psi at ${Math.round(cs.warm.rpm)} RPM`);
    ok(cs.held.park === 'OFF' && cs.held.chocks && cs.held.moved < 0.05 && cs.held.rmin >= cs.held.want - 50 && cs.held.rmax <= cs.held.want + 50,
      `the chocks hold the aircraft at the run-up RPM with the parking brake off: moved ${r1(cs.held.moved * 1000)} mm in 10 s at ${Math.round(cs.held.rmin)}–${Math.round(cs.held.rmax)} RPM (engine.runup_rpm ${cs.held.want})`);
    await ev(pg, () => window.__flight.camera('eye')); await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(SHOTS, `simhook-runup-chocks-${tag}.png`) });
    const free = await ev(pg, () => { const S = window.__sim, a = S.state(); S.chocks(false); const b2 = S.step(600); S.chocks(true); S.input({ throttle: 0 }); S.step(600); const c = S.state(); return { moved: Math.hypot(b2.x_m - a.x_m, b2.z_m - a.z_m), gs: b2.gs_kt, stopped: c.gs_kt }; });
    ok(free.moved > 1, `without the chocks the same run-up rolls the aircraft ${r1(free.moved)} m in 5 s (GS ${r1(free.gs)} kt); chocks back in and idle: GS ${r1(free.stopped, 100)} kt`);

    // ---- the 2017-2022 panel: the loop takes the new systems
    const v17 = await ev(pg, () => {
      window.__sim.resume();
      window.__flight.variant('2017-2022');
      const S = window.__sim; S.pause();
      const a = S.state(), b2 = S.step(120);
      const v = window.__flight.view();
      return { variant: window.__flight.state().variant, steps: b2.steps - a.steps, chocks: b2.chocks, sb: v.sb, msl: b2.msl_ft };
    });
    ok(v17.variant === '2017-2022' && v17.steps === 120 && v17.chocks && Math.abs(v17.sb.alt_ft - v17.msl) < 30, `2017-2022: the hook steps the new systems (${v17.steps} steps), the standby altimeter ${r1(v17.sb.alt_ft)} ft`);
    await ev(pg, () => { window.__sim.resume(); window.__flight.variant('2023+'); });
    ok(!pg._errs.length, `${tag}: no console or page error ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();
  }

  // ================================================================ phone: the air start in real time, the PFD
  {
    const tag = '390x844';
    const pg = await open({ w: 390, h: 844, touch: true });
    await go(pg, { view: 'fly' });
    const a = await ev(pg, () => { const r = window.__sim.airStart(); return { ok: r.ok, s: window.__sim.state() }; });
    await pg.waitForTimeout(3000);
    const b2 = await ev(pg, () => ({ s: window.__sim.state(), air: window.__flight.view().air }));
    ok(a.ok && b2.s.t - a.s.t > 0.5 && Math.abs(b2.s.alt_ft - a.s.alt_ft) < 10 && Math.abs(b2.air.vs_fpm) < 50 && Math.abs(b2.air.roll_deg) < 1,
      `${tag} air start in real time: ${r1(b2.s.t - a.s.t, 100)} s of flight in 3 s of wall time, ${r1(b2.s.alt_ft)} ft, VS ${r1(b2.air.vs_fpm)} fpm, roll ${r1(b2.air.roll_deg, 100)}°`);
    await ev(pg, () => window.__flight.camera('pfd')); await pg.waitForTimeout(600);
    await pg.screenshot({ path: path.join(SHOTS, `simhook-airstart-pfd-${tag}.png`) });
    ok(!pg._errs.length, `${tag}: no console or page error ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();
  }

  await b.close(); srv.close();
  oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  console.log(`screenshots: ${SHOTS}`);
  console.log(fails.length ? `FLIGHT SIM HOOK FAILED: ${fails.length}` : `FLIGHT SIM HOOK OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x)); for (const m of LAST_ERRS) console.log('page error:', m); console.error(e); process.exit(1); });
