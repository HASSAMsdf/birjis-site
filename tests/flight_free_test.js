// Free flight on the cockpit page alone (/c172/flight/?solo=1) in Chromium (SwiftShader): the start card, the view «طيران» (Phase 5, W7;
// decisions ق138–ق149; docs/flight-contract.md «Phase 5, core (free flight)»; docs/cockpit-unify-contract.md). A subscriber (stubbed /api/auth/me) at 1280x800 with the mouse and the
// keyboard, and on a phone (touch) at 390x844 upright and 844x390 landscape; a visitor at 1280x800:
//   - the start card «طيران حر»: six start buttons, the cold aircraft in a card of its own («تشغيل من الصفر»), 44 px targets, behind the same check as
//     the cockpit's modes (gate(), ق1)
//   - lined up on 27 (a real click): the world's pixels show through the windshield (the frame with the world against the same
//     frame with the world's scene hidden), the touch overlay is there, the hit buttons not under it answer a click, and with the
//     overlay hidden (the bar's «أدوات الطيران») every hit button does; a tap on a cockpit switch in flight changes the systems
//   - the keyboard throttle (PageUp / PageDown) moves the systems' throttle and the 3D lever
//   - pause (the button and P): the sim time stops, the sounds are paused, the chip says so; resumed it goes on; in the air a pause
//     also freezes the auto-rudder and a held throttle key (review F2)
//   - the camera (C and the button): seat → chase → tower → seat; outside the seat the hit buttons are hidden and the outside model
//     is drawn
//   - in the drawer («اللوحة»): the settings sheet (hand, the yoke's sensitivity, auto-rudder, volume, mute, time of day), the sound button = its mute,
//     Escape closes it; «ليل» lights the airfield within the draw budget and «نهار» puts the lights out (ق164)
//   - a crash (a wing on the ground): the crash screen with the cause in Arabic, the loop paused, the screen behind inert (Tab stays
//     in the dialog: review F3); «أعد» puts the aircraft back at the start on the same page (no reload), «رجوع» from the bar goes
//     back to the start screen and frees what the screen made
//   - a deep link #fly-<start> opens the flight for a subscriber; in the air, each of the five cockpit modes leaves the displays on
//     the aircraft flying (review F1), «محاكاة» has no slider there and «أعطال» acts on the flying aircraft
//   - the phone: upright and on its side alike the flight runs, on the same scene, with the overlay's controls in reach and no word
//     to turn it
//   - a visitor: the lock, no start button, #fly-lineup stays on the start screen, no /api/cockpit/1; in the cockpit «استكشاف» works and
//     «طيران» is a lock over the held scene, which stays as it was
//   - every page: no console error, no page error, no request to another host
// Frame times under SwiftShader are not GPU numbers. Stubs: /api/auth/me, /api/progress, /api/cockpit/1.
// usage: node tests/flight_free_test.js  (FLIGHT_SHOTS=<dir> keeps the shots; run it under flock with the other browser tests)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { SOLO, reveal } = require('./lib/ck_page.cjs');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
const VISITOR = { user: null, config: {} };
const STARTS = ['ramp_cold', 'ramp_run', 'hold', 'lineup', 'final', 'downwind', 'cruise'];
const oks = [], fails = [];
const ok = (c, m) => (c ? oks : fails).push(m);
const r1 = (x, k = 10) => Math.round(x * k) / k;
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

  // a page with the stubs; pg._errs: console and page errors, pg._far: requests to another host, pg._ck: /api/cockpit/1 requests
  async function open(o) {
    const ctx = await b.newContext({ viewport: { width: o.w, height: o.h }, isMobile: !!o.touch, hasTouch: !!o.touch, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const pg = await ctx.newPage();
    pg._errs = []; pg._far = []; pg._ck = 0; pg._tap = !!o.touch; LAST_ERRS = pg._errs;
    pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    pg.on('request', (q) => { const u = q.url(); if (!u.startsWith(U) && !/^(data|blob|about):/.test(u)) pg._far.push(u.slice(0, 120)); });
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o.paid ? PAID_ME : VISITOR) }));
    await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
    await pg.route('**/api/cockpit/1', (r) => { pg._ck++; return r.fulfill({ status: o.paid ? 200 : 401, contentType: 'application/json', body: o.paid ? '{"modes":null,"facts":{}}' : '{"error":"signin","section":1}' }); });
    if (o.texLedger) await pg.addInitScript(() => {   // the GL textures alive (created, not deleted) with their first size
      const L = (window.__tex = new Map()), P = WebGL2RenderingContext.prototype, oc = P.createTexture, od = P.deleteTexture, ob = P.bindTexture, oi = P.texImage2D, os = P.texStorage2D, o3 = P.texImage3D;
      let cur = null;
      P.createTexture = function () { const t = oc.call(this); L.set(t, ''); return t; };
      P.deleteTexture = function (t) { L.delete(t); return od.call(this, t); };
      P.bindTexture = function (g, t) { cur = t; return ob.call(this, g, t); };
      P.texImage2D = function (...a) { if (cur && L.get(cur) === '') L.set(cur, a.length >= 8 ? `${a[3]}x${a[4]}` : `${a[5] && a[5].width}x${a[5] && a[5].height}`); return oi.apply(this, a); };
      P.texStorage2D = function (...a) { if (cur && L.get(cur) === '') L.set(cur, `${a[3]}x${a[4]}`); return os.apply(this, a); };
      P.texImage3D = function (...a) { if (cur && L.get(cur) === '') L.set(cur, `${a[3]}x${a[4]}x${a[5]}`); return o3.apply(this, a); };
    });
    await pg.goto(U + SOLO + (o.hash || ''));
    // the start page, or the scene of an address (nothing of the start page is under it)
    await pg.waitForFunction('window.__flight && window.__sim && (document.querySelector("[data-enter]") || window.__flight.screen !== "start")', null, { timeout: 30000 });
    return pg;
  }
  const ev = (pg, f, a) => pg.evaluate(f, a);
  const fly = (pg) => ev(pg, () => window.__flight.state().fly);
  const sim = (pg) => ev(pg, () => window.__sim.state());
  const settle = (pg, ms = 60000) => pg.waitForFunction('window.__flight.state().fly && window.__flight.state().fly.world.pending === 0', null, { timeout: ms }).then(() => true, () => false);
  const clean = async (pg, tag) => {
    ok(!pg._errs.length, `${tag}: no console or page error ${pg._errs.slice(0, 3).join(' | ')}`);
    ok(!pg._far.length, `${tag}: no request to another host ${pg._far.slice(0, 3).join(' ')}`);
  };
  // the hit buttons in the stage and how many answer at their centre (elementFromPoint is a hit button: the yoke's keys sit on the yoke)
  const reach = (pg) => ev(pg, () => {
    const st = document.querySelector('.fl-stage').getBoundingClientRect();
    const bs = [...document.querySelectorAll('.fl-hitlayer button')].filter((e) => { const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; return r.width > 0 && x > st.left && x < st.right && y > st.top && y < st.bottom; });
    const hidden = [];
    for (const e of bs) { const r = e.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(h && h.closest('.fl-hitlayer'))) hidden.push(`${e.dataset.ids}<${h ? (h.className || h.tagName) : 'none'}`); }
    return { n: bs.length, hidden };
  });
  // the touch controls lie on the lower part of the panel, on no display and not on the windshield (measured by flight_overlay_test.js):
  // what is under them comes back whole when the bar's button puts them away, and they return with it
  const reachOff = async (pg) => {
    const key = () => (pg._tap ? pg.tap('[data-ctl]') : pg.click('[data-ctl]')), shown = (on) => pg.waitForFunction((v) => [...document.querySelectorAll('.fl-ctl [data-zone]')].some((z) => z.getClientRects().length) === v, on, { timeout: 10000 }).then(() => true, () => false);
    const on = await reach(pg); await key(); const gone = await shown(false); await pg.waitForTimeout(300);
    const off = await reach(pg); await key(); const back = await shown(true);
    return { ok: gone && back && off.n > 5 && off.hidden.length === 0, text: `${on.n - on.hidden.length} of ${on.n} hit buttons answer beside them, ${off.n - off.hidden.length} of ${off.n} with them put away${off.hidden.length ? ` (${off.hidden.join(', ')})` : ''}; gone ${gone}, back ${back}` };
  };

  // ================================================================ desktop, a subscriber
  {
    const tag = '1280x800';
    const pg = await open({ w: 1280, h: 800, paid: true, texLedger: true });
    // ---- the start card
    await pg.waitForSelector('[data-fly]', { timeout: 30000 });
    const card = await ev(pg, () => {
      const bs = [...document.querySelectorAll('[data-fly]')];
      return { ids: bs.map((x) => x.dataset.fly), small: bs.filter((x) => { const r = x.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).length, lock: !!document.querySelector('.fl-flylock'), starts: window.__flight.starts.length, free: [...document.querySelectorAll('.fl-free [data-fly]')].map((x) => x.dataset.fly) };
    });
    ok(JSON.stringify(card.ids) === JSON.stringify(STARTS) && card.starts === 7 && !card.small && !card.lock && card.free.join() === STARTS.slice(1).join(), `${tag} start cards: ${card.ids.join(', ')} («طيران حر»: ${card.free.length}, without the cold aircraft), all ≥ 44 px, no lock`);
    await pg.screenshot({ path: path.join(SHOTS, `free-start-${tag}.png`) });

    // ---- lined up on 27, by a real click (the sounds start in that gesture)
    await pg.click('[data-fly="lineup"]');
    await pg.waitForFunction('window.__flight.ready && window.__flight.screen === "flight"', null, { timeout: 60000 });
    const f0 = await fly(pg), s0 = await sim(pg), hash0 = await ev(pg, () => location.hash);
    ok(f0.start === 'lineup' && hash0 === '#fly-lineup' && s0.onGround && !s0.chocks && f0.cam === 'cockpit' && f0.audio.unlocked,
      `${tag} lineup: on the ground, chocks out, hash ${hash0}, camera ${f0.cam}, sound unlocked ${f0.audio.unlocked}, quality ${f0.quality}`);
    const settled = await settle(pg, 90000);
    const fx = await fly(pg);
    // ---- the start's own annunciations are not toasted (ق162): lined up at idle, LOW VOLTS lights on the PFD (the alternator gives
    // less than the loads at idle, IM), but no toast greets the player before a tap or a key
    await pg.waitForFunction('window.__sim.state().t > 5', null, { timeout: 60000 }).catch(() => {});
    const toastNow = () => ev(pg, () => { const t = document.querySelector('.fl-toast'); return { on: !!t && 'on' in t.dataset, text: t ? t.textContent : '' }; });
    const q0 = await ev(pg, () => ({ annun: window.__flight.sys.out.annun.slice(), rpm: window.__flight.sys.out.eng.rpm, quiet: window.__flight.state().fly.quiet, t: window.__sim.state().t })), qt0 = await toastNow();
    ok(q0.annun.includes('LOW VOLTS') && q0.quiet && !qt0.on,
      `${tag} the start's own news: at ${r1(q0.rpm, 1)} RPM LOW VOLTS is on (${q0.annun.join(', ')}) at t ${r1(q0.t, 10)} s, and no toast before the player acts (toast ${qt0.on ? '«' + qt0.text + '»' : 'none'})`);
    // a gamepad-only player acts too (review B-2): a pad at rest leaves the start quiet, its stick moved ends it (no tap, no key)
    const gq = await ev(pg, async () => {
      const pad = { id: 'test pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [] };
      const own = Object.getOwnPropertyDescriptor(navigator, 'getGamepads');
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await wait(300);
      const rest = window.__flight.state().fly.quiet;
      pad.axes = [0, 0.6, 0, 0]; await wait(300);
      pad.axes = [0, 0, 0, 0]; await wait(200);
      const moved = window.__flight.state().fly.quiet;
      if (own) Object.defineProperty(navigator, 'getGamepads', own); else delete navigator.getGamepads;
      return { rest, moved };
    });
    ok(gq.rest === true && gq.moved === false, `${tag} a gamepad: at rest the start stays quiet (${gq.rest}), its stick moved ends the quiet start (quiet ${gq.moved})`);
    ok(settled && fx.world.drawn > 0 && fx.draw && fx.draw.world.calls > 0 && fx.draw.world.triangles > 0,
      `${tag} the world drawn under the cockpit: ${fx.world.drawn} pieces, ${fx.draw && fx.draw.world.calls} of ${fx.draw && fx.draw.calls} draw calls, ${fx.draw && fx.draw.world.triangles} triangles (settled ${settled})`);
    // the world's pixels in the windshield: the same frame with and without the world's scene (copied in the render's own task)
    const px = await ev(pg, () => {
      const F = window.__flight, cv = F.renderer.domElement, w = cv.width, h = cv.height;
      const grab = () => { F.render(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); return g.getImageData(0, 0, w, Math.round(h * 0.45)).data; };
      window.__sim.pause();
      const a = grab(); F.flight.world.scene.visible = false; const n = grab(); F.flight.world.scene.visible = true; grab();
      window.__sim.resume();
      let diff = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - n[i]) + Math.abs(a[i + 1] - n[i + 1]) + Math.abs(a[i + 2] - n[i + 2]) > 30) diff++;
      return { frac: diff / (a.length / 4) };
    });
    ok(px.frac > 0.05, `${tag} the world's pixels through the windshield: ${r1(px.frac * 100)} % of the stage's upper 45 % change when the world is left out`);
    await pg.screenshot({ path: path.join(SHOTS, `free-lineup-eye-${tag}.png`) });
    // the overlay, and the hit layer under it
    const ov = await ev(pg, () => { const c = document.querySelector('.fl-ctl'); return { shown: !!c && !c.hidden, zones: c ? c.querySelectorAll('[data-zone]').length : 0 }; });
    const ra = await reachOff(pg);
    ok(ov.shown && ov.zones >= 3 && ra.ok, `${tag} the touch controls (${ov.zones} drag zones): ${ra.text}`);
    // a cockpit switch tapped in flight: the switch panel's view (a preset works in flight as on the cockpit screen), then the first
    // single two-position switch in sight
    await ev(pg, () => window.__flight.camera('switches', 0)); await pg.waitForTimeout(400);
    const sw = await ev(pg, () => {
      const F = window.__flight, CS = F.controls.controls || F.controls, two = new Set(CS.filter((c) => Array.isArray(c.positions) && c.positions.length === 2 && c.type !== 'breaker' && !/^cb_/.test(c.id)).map((c) => c.id));
      const st = document.querySelector('.fl-stage').getBoundingClientRect();
      for (const e of document.querySelectorAll('.fl-hitlayer button')) {
        const ids = (e.dataset.ids || '').split(' ');
        if (ids.length !== 1 || !two.has(ids[0])) continue;
        const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (x < st.left + 60 || x > st.right - 60 || y < st.top + 60 || y > st.bottom - 60) continue;
        const h = document.elementFromPoint(x, y); if (!(h && (h === e || e.contains(h)))) continue;
        const c = CS.find((k) => k.id === ids[0]);
        return { id: ids[0], key: c.state_key, x, y, v: F.sys.sw[c.state_key] };
      }
      return null;
    });
    if (sw) {
      await pg.mouse.click(sw.x, sw.y); await pg.waitForTimeout(300);
      const v1 = await ev(pg, (k) => window.__flight.sys.sw[k], sw.key);
      ok(v1 !== sw.v, `${tag} a tap on «${sw.id}» in flight: ${sw.v} → ${v1}`);
      if (v1 !== sw.v) { await pg.mouse.click(sw.x, sw.y); await pg.waitForTimeout(200); }
      await ev(pg, () => window.__flight.state().card && document.querySelector('[data-close]') && document.querySelector('[data-close]').click());
    } else ok(false, `${tag} no single two-position switch in sight to tap`);
    await ev(pg, () => window.__flight.camera('eye')); await pg.waitForTimeout(300);

    // ---- the keyboard throttle: the systems' throttle and the 3D lever
    const pull = () => ev(pg, () => { const p = window.__flight.cockpit.parts('throttle') || []; const s = p.find((q) => q.role === 'pullRound') || p[0]; return s ? s.m.slice(12, 15) : null; });
    await ev(pg, () => document.querySelector('[data-pause]').focus());
    const th0 = await ev(pg, () => window.__flight.sys.sw['eng.throttle']), m0 = await pull();
    await pg.keyboard.down('PageUp'); await pg.waitForTimeout(700); await pg.keyboard.up('PageUp'); await pg.waitForTimeout(200);
    const th1 = await ev(pg, () => window.__flight.sys.sw['eng.throttle']), m1 = await pull();
    const moved = m0 && m1 && m0.some((x, i) => Math.abs(x - m1[i]) > 1e-4);
    ok(th1 - th0 > 0.1 && moved, `${tag} PageUp held 0.7 s: throttle ${r1(th0, 100)} → ${r1(th1, 100)}, the 3D knob ${moved ? 'moved' : 'did not move'} (${m0 && m0.map((x) => r1(x, 1000))} → ${m1 && m1.map((x) => r1(x, 1000))})`);
    await pg.keyboard.down('F2'); await pg.waitForTimeout(1200); await pg.keyboard.up('F2'); await pg.waitForTimeout(200);
    const th2 = await ev(pg, () => window.__flight.sys.sw['eng.throttle']);
    ok(th2 < th1 - 0.1, `${tag} F2 held: throttle back to ${r1(th2, 100)}`);
    // the player acted: back at idle, LOW VOLTS comes on again and is told
    // counted in the aircraft's own time (6 s of it): without a graphics card the flight runs several times slower than the clock on the wall
    const t0 = await ev(pg, () => window.__sim.state().t);
    const told = await pg.waitForFunction((t0) => { const t = document.querySelector('.fl-toast'); return t && 'on' in t.dataset && /LOW VOLTS/.test(t.textContent) ? 'told' : window.__sim.state().t - t0 > 6 ? 'late' : false; }, t0, { timeout: 120000, polling: 'raf' }).then(async (h) => (await h.jsonValue()) === 'told', () => false);
    const q1 = await ev(pg, () => ({ quiet: window.__flight.state().fly.quiet, rpm: window.__flight.sys.out.eng.rpm })), qt1 = await toastNow();
    ok(told && !q1.quiet, `${tag} after the player's keys, back at idle (${r1(q1.rpm, 1)} RPM): the toast «${qt1.text}»`);

    // ---- pause: the button and P
    await pg.click('[data-pause]'); await pg.waitForTimeout(150);
    const p0 = await sim(pg); await pg.waitForTimeout(700); const p1 = await sim(pg), fp = await fly(pg);
    ok(fp.paused && p1.t === p0.t && fp.audio.paused && /متوقّف/.test(fp.chip), `${tag} paused by the button: t ${r1(p0.t, 1000)} → ${r1(p1.t, 1000)}, sounds paused ${fp.audio.paused}, chip «${fp.chip}»`);
    await pg.keyboard.press('p'); await pg.waitForTimeout(700);
    const p2 = await sim(pg), fq = await fly(pg);
    ok(!fq.paused && p2.t > p1.t && !fq.audio.paused, `${tag} P resumes: t ${r1(p1.t, 1000)} → ${r1(p2.t, 1000)}`);
    await pg.keyboard.press('p'); await pg.waitForTimeout(150);
    const p3 = await fly(pg); await pg.keyboard.press('p');
    ok(p3.paused, `${tag} P pauses too`);

    // ---- the cameras: seat → chase → tower → seat (C and the button)
    const cams = [];
    for (const how of ['key', 'button', 'key']) {
      if (how === 'key') await pg.keyboard.press('c'); else await pg.click('[data-cam]');
      await pg.waitForTimeout(900);
      const f = await fly(pg);
      cams.push(f);
      if (f.cam !== 'cockpit') { await settle(pg, 45000); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `free-lineup-${f.cam}-${tag}.png`) }); }
    }
    const camLabel = await ev(pg, () => document.querySelector('[data-cam]').getAttribute('aria-label'));
    // the outside aircraft follows the time of day like the world and the cockpit do (its reflections and its lamps' glow)
    const extTimes = await ev(pg, () => { const f = window.__flight.flight, was = window.__flight.state().fly.time, out = []; for (const t of ['night', 'dusk', was || 'day']) { f.setTime(t); out.push(`${t}:${window.__flight.state().fly.ext.time}`); } return out; });
    ok(extTimes.length === 3 && extTimes.every((x) => { const [a, b] = x.split(':'); return a === b; }), `${tag} the outside aircraft takes each time of day: ${extTimes.join(' ')}`);
    ok(cams.map((f) => f.cam).join() === 'chase,tower,cockpit' && cams[0].hitsHidden && cams[1].hitsHidden && !cams[2].hitsHidden && cams[0].ext && cams[0].ext.meshes > 0 && cams[0].draw.world.calls > 0,
      `${tag} the camera cycles ${cams.map((f) => f.cam).join(' → ')}: hit buttons hidden outside the seat, the outside model ${cams[0].ext && cams[0].ext.meshes} meshes / ${cams[0].ext && cams[0].ext.drawCalls} draw calls (built in ${cams[0].ext && Math.round(cams[0].ext.buildMs)} ms), button «${camLabel}»`);

    // ---- the settings sheet, from the drawer
    await reveal(pg, '[data-set]');
    await pg.click('[data-set]'); await pg.waitForTimeout(300);
    const set = await ev(pg, () => { const f = document.querySelector('.fl-set'); if (!f) return null; const names = [...new Set([...f.elements].map((e) => e.name).filter(Boolean))]; const r = f.getBoundingClientRect(); return { names, open: window.__flight.state().fly.settingsOpen, expanded: document.querySelector('[data-set]').getAttribute('aria-expanded'), inForm: f.contains(document.activeElement), w: r.width, h: r.height }; });
    ok(set && ['hand', 'yokeSens', 'autoRudder', 'volume', 'muted', 'time'].every((n) => set.names.includes(n)) && set.open && set.expanded === 'true' && set.inForm,
      `${tag} the settings sheet: ${set && set.names.join(', ')}; focus inside`);
    await pg.screenshot({ path: path.join(SHOTS, `free-settings-${tag}.png`) });
    // the time of day (ق164): «ليل» in the sheet lights the airfield (sim/airfield_lights.js) in the world's one Points object;
    // lined up on 27 the pilot sees the white edge lines, the yellow caution zone at the far end, the far end's red and the blue
    // taxiway edges; the draw budget holds (≤ 150 draw calls, ≤ 300k triangles in the cockpit); «نهار» puts them out again
    await pg.selectOption('.fl-set select[name=time]', 'night'); await pg.waitForTimeout(600);
    const nt = await ev(pg, () => { const f = window.__flight.state().fly, w = window.__flight.flight.world, ws = w.stats(), o = w.scene.getObjectByName('airfield-lights');
      return { time: f.time, lamps: ws.lamps, visible: !!(o && o.visible), draw: f.draw, stored: JSON.parse(localStorage.getItem('birjis-flight-settings') || '{}').time }; });
    const seen = nt.lamps.seen || {};
    ok(nt.time === 'night' && nt.stored === 'night' && nt.lamps.on && nt.visible && nt.lamps.lit > 100 && ['white', 'yellow', 'red', 'blue'].every((c) => seen[c] > 0)
      && nt.draw && nt.draw.calls <= 150 && nt.draw.triangles <= 300000,
      `${tag} «ليل»: ${nt.lamps.lit} of ${nt.lamps.n} airfield lights drawn (${Object.entries(seen).map(([c, n]) => c + ' ' + n).join(', ')}), ${nt.draw && nt.draw.calls} draw calls, ${nt.draw && nt.draw.triangles} triangles`);
    await pg.screenshot({ path: path.join(SHOTS, `free-night-lineup-${tag}.png`) });
    await pg.selectOption('.fl-set select[name=time]', 'day'); await pg.waitForTimeout(400);
    const dy = await ev(pg, () => { const w = window.__flight.flight.world, ws = w.stats(); return { time: window.__flight.state().fly.time, lamps: ws.lamps, visible: w.scene.getObjectByName('airfield-lights').visible }; });
    ok(dy.time === 'day' && !dy.lamps.on && !dy.visible && dy.lamps.lit === 0, `${tag} «نهار»: the airfield lights out (${dy.lamps.lit} drawn, hidden ${!dy.visible})`);
    await ev(pg, () => document.querySelector('.fl-set input[name=volume]').focus());
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
    const sc = await ev(pg, () => ({ open: window.__flight.state().fly.settingsOpen, focus: document.activeElement && document.activeElement.hasAttribute('data-set'), drawer: window.__flight.drawer() }));
    ok(!sc.open && sc.focus && sc.drawer, `${tag} Escape closes the sheet and nothing else (the drawer open ${sc.drawer}), the focus back on its button`);
    // the drawer's sound button is the sheet's mute (the sheet lies over the drawer: opened again to read it)
    await pg.click('[data-snd]'); await pg.waitForTimeout(200);
    const mu = await ev(pg, () => ({ pressed: document.querySelector('[data-snd]').getAttribute('aria-pressed'), audio: window.__flight.state().fly.audio.muted, stored: JSON.parse(localStorage.getItem('birjis-flight-settings') || '{}').muted }));
    await pg.click('[data-set]'); await pg.waitForTimeout(200);
    const box = await ev(pg, () => document.querySelector('.fl-set input[name=muted]').checked);
    ok(box && mu.pressed === 'true' && mu.audio && mu.stored === true, `${tag} the sound button mutes: the sheet's box ${box}, pressed ${mu.pressed}, audio muted ${mu.audio}, kept ${mu.stored}`);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
    await pg.click('[data-snd]');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
    const dc = await ev(pg, () => ({ drawer: window.__flight.drawer(), focus: document.activeElement && document.activeElement.hasAttribute('data-panel') }));
    ok(!dc.drawer && dc.focus, `${tag} Escape again closes the drawer, the focus on its button`);

    // ---- a crash, then «أعد» on the same page
    await ev(pg, () => { window.__mark = 42; window.__sim.setState({ agl_ft: 30, roll: 80, kias: 90 }); });
    const crashed = await pg.waitForFunction('window.__flight.state().fly.crash', null, { timeout: 60000 }).then(() => true, () => false);
    await pg.waitForTimeout(300);
    const cr = await ev(pg, () => { const c = document.querySelector('.fl-crash'); return { fly: window.__flight.state().fly, shown: !c.hidden, cause: c.querySelector('[data-cause]').textContent, focus: document.activeElement && document.activeElement.textContent, t: window.__sim.state().t, simCrash: window.__sim.state().crashed }; });
    await pg.waitForTimeout(500);
    const crT = await ev(pg, () => window.__sim.state().t);
    ok(crashed && cr.shown && /[\u0600-\u06FF]/.test(cr.cause) && cr.fly.paused && crT === cr.t && cr.focus === 'أعد' && cr.fly.audio.paused && /تحطّم/.test(cr.fly.chip),
      `${tag} the crash (${cr.fly.crash && cr.fly.crash.cause}): «${cr.cause}», the loop stopped, the focus on «${cr.focus}»`);
    const ct0 = await toastNow(); await pg.waitForTimeout(700); const ct1 = await toastNow();
    ok(!ct0.on && !ct1.on, `${tag} no toast over the crash screen (ق162): ${ct0.on || ct1.on ? '«' + (ct0.text || ct1.text) + '»' : 'none'}, 0.7 s later ${ct1.on ? 'shown' : 'none'}`);
    await pg.screenshot({ path: path.join(SHOTS, `free-crash-${tag}.png`) });
    // the crash dialog is modal (review F3): the screen behind is inert, so Tab stays in the dialog (or leaves the page for the
    // browser's own controls), as on the rotate message
    const tabs = [];
    for (let i = 0; i < 4; i++) { await pg.keyboard.press('Tab'); tabs.push(await ev(pg, () => { const a = document.activeElement; return !a || a === document.body ? 'page' : a.closest('.fl-crash') ? a.textContent.trim() : 'OUT ' + (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 24); })); }
    const behind = await ev(pg, () => [...document.querySelector('.fl-app').children].filter((c) => !c.classList.contains('fl-crash') && !c.inert).map((c) => c.className));
    ok(tabs.every((x) => !x.startsWith('OUT')) && !behind.length, `${tag} the crash dialog is modal: Tab goes ${tabs.join(' → ')}; not inert behind it: ${behind.join(', ') || 'nothing'}`);
    await pg.click('[data-again]'); await pg.waitForTimeout(600);
    const ag = await ev(pg, () => ({ mark: window.__mark, fly: window.__flight.state().fly, s: window.__sim.state(), shown: !document.querySelector('.fl-crash').hidden, hash: location.hash, ctl: !document.querySelector('.fl-ctl').hidden, inert: [...document.querySelector('.fl-app').children].filter((c) => c.inert).map((c) => c.className) }));
    ok(ag.mark === 42 && !ag.fly.crash && !ag.shown && !ag.fly.paused && !ag.s.crashed && ag.s.onGround && ag.s.kias < 5 && ag.hash === '#fly-lineup' && ag.ctl && !ag.inert.length,
      `${tag} «أعد»: the same page (mark ${ag.mark}), back on the runway (on the ground ${ag.s.onGround}, ${r1(ag.s.kias)} kt), flying again, the overlay back, nothing inert (${ag.inert.join(', ') || 'none'})`);

    // ---- «رجوع»: the start screen, the focus on the start button, what the screen made freed
    await ev(pg, () => { const r = window.__flight.renderer, d = r.dispose.bind(r); r.dispose = () => { window.__texAlive = [...window.__tex.values()]; return d(); }; });
    await pg.click('[data-leave]');
    await pg.waitForFunction('window.__flight.screen === "start"', null, { timeout: 15000 });
    const lv = await ev(pg, () => ({ hash: location.hash, focus: document.activeElement && document.activeElement.dataset.fly, last: window.__flight.lastLeave, alive: window.__texAlive }));
    ok(lv.hash === '' && lv.focus === 'lineup', `${tag} «رجوع»: the start screen, hash «${lv.hash}», the focus on the lineup button`);
    // what the screen made is freed: the same geometries and programs; the textures too but for three.js's own 16x16 DFG table (a
    // module-level texture every PBR material shares, uploaded when the outside model is first drawn and freed with the context that
    // leave() drops), told apart by the GL texture sizes still alive when the renderer is disposed (the renderer's own 1x1 empty
    // textures, one per texture kind, also live until then; three.js does not count them)
    const L = lv.last || { start: {}, end: {} }, extra = (L.end.textures || 0) - (L.start.textures || 0), alive = lv.alive || [];
    ok(L.end.geometries === L.start.geometries && L.end.programs === L.start.programs && extra === alive.filter((x) => x === '16x16').length && alive.every((x) => /^(16x16|1x1|1x1x1)$/.test(x)) && extra <= 1,
      `${tag} memory after leaving the flight: ${JSON.stringify(L.start)} → ${JSON.stringify(L.end)}; GL textures alive at dispose: ${alive.join(', ') || 'none'} (three's DFG table)`);
    await clean(pg, tag);
    await pg.context().close();
  }

  // ================================================================ a deep link, a subscriber
  {
    const tag = 'deep link';
    const pg = await open({ w: 1280, h: 800, paid: true, hash: '#fly-cruise' });
    const okd = await pg.waitForFunction('window.__flight.ready && window.__flight.screen === "flight"', null, { timeout: 60000 }).then(() => true, () => false);
    await pg.waitForTimeout(1500);
    const s = okd ? await sim(pg) : null, f = okd ? await fly(pg) : null;
    ok(okd && f.start === 'cruise' && !s.onGround && s.agl_ft > 1500 && s.kias > 70 && !f.paused, `${tag} #fly-cruise: in the air at ${s && r1(s.agl_ft)} ft AGL, ${s && r1(s.kias)} kt`);
    // ---- the five cockpit modes in flight (review F1 of the free-flight core): whatever the mode, the displays get the aircraft
    // flying (the sliders of «محاكاة» and «أعطال» are the cockpit screen's), «محاكاة» has no slider here and its line reads the
    // aircraft, «أعطال» acts on the flying aircraft's systems. A bank first, so that a frozen picture cannot pass.
    await ev(pg, () => window.__sim.input({ yoke: [0, 0.4] }));
    await pg.waitForTimeout(2000);
    const md = [];
    for (const m of ['sim', 'fail', 'check', 'quiz', 'explore']) {
      await ev(pg, (m) => document.querySelector(`.fl-mtabs [data-m="${m}"]`).click(), m);
      await pg.waitForTimeout(400);
      md.push(await ev(pg, () => {
        const a = window.__flight.view().air, s = window.__sim.state(), st = window.__flight.state().mode;
        const d = { ias: a.ias_kt - s.kias, roll: a.roll_deg - s.roll, pitch: a.pitch_deg - s.pitch };
        return { m: st.mode, sv: !!st.simView, roll: s.roll, err: Math.max(...Object.values(d).map(Math.abs)), d, sliders: document.querySelectorAll('.fl-modebox input[type=range]').length, line: ((document.querySelector('.fl-modebox [data-sim-out]') || {}).textContent || '').trim() };
      }));
    }
    ok(md.map((x) => x.m).join() === 'sim,fail,check,quiz,explore' && md.every((x) => !x.sv && x.err < 0.5) && Math.abs(md[0].roll) > 10,
      `${tag} the five modes in flight: the displays get the aircraft flying in each (${md.map((x) => `${x.m} ${x.sv ? 'SLIDERS' : 'live'} err ${r1(x.err, 100)}`).join(', ')}; bank ${r1(md[0].roll)}°)`);
    ok(md[0].sliders === 0 && /°\/s/.test(md[0].line), `${tag} «محاكاة» in flight: ${md[0].sliders} sliders, the line reads the aircraft «${md[0].line}»`);
    await ev(pg, () => document.querySelector('.fl-mtabs [data-m="fail"]').click()); await pg.waitForTimeout(300);
    const fm = await ev(pg, () => {
      const F = window.__flight, b = document.querySelector('.fl-modebox [data-f="alt_static"]');
      b.click(); const on = F.sys.sw['air.alt_static'], a = F.view().air, s = window.__sim.state(), sv = !!F.state().mode.simView;
      b.click(); return { on, off: F.sys.sw['air.alt_static'], err: Math.abs(a.ias_kt - s.kias), sv };
    });
    ok(fm.on === 'ON' && fm.off === 'OFF' && !fm.sv && fm.err < 0.5, `${tag} «أعطال» in flight: ALT STATIC AIR ${fm.on} then ${fm.off} on the flying aircraft, the displays still live (IAS error ${r1(fm.err, 100)} kt)`);
    await ev(pg, () => { document.querySelector('.fl-mtabs [data-m="explore"]').click(); window.__sim.input({ yoke: [0, 0] }); });
    // ---- a pause freezes the controls' own clocks too (review F2): the auto-rudder does not wind up on the frozen slip, and a held
    // throttle key does not move the throttle; banked first, so that the ball is off centre
    await ev(pg, () => window.__sim.input({ yoke: [0, 0.4] }));
    // the ball swings through the centre while the bank grows: pause when it is off centre (up to 10 s), in the page itself, so that a slow machine does not miss the moment
    await pg.waitForTimeout(1000);
    await pg.waitForFunction(() => { if (Math.abs(window.__sim.state().slip) < 0.02) return false; document.querySelector('[data-pause]').click(); return true; }, null, { polling: 50, timeout: 10000 }).catch(() => pg.click('[data-pause]'));
    await pg.waitForTimeout(200);
    const pz = () => ev(pg, () => ({ auto: window.__flight.flight.controls.state().auto, ped: window.__flight.sys.sw['ctl.pedals'][0], slip: window.__sim.state().slip, thr: window.__flight.sys.sw['eng.throttle'], t: window.__sim.state().t, paused: window.__flight.state().fly.paused }));
    const z0 = await pz();
    await pg.keyboard.down('PageDown'); await pg.waitForTimeout(1200); await pg.keyboard.up('PageDown');
    await pg.waitForTimeout(1500);
    const z1 = await pz();
    ok(z0.paused && z1.paused && z1.t === z0.t && Math.abs(z0.slip) > 0.01 && z1.auto === z0.auto && z1.ped === z0.ped && z1.thr === z0.thr,
      `${tag} paused 2.9 s with the ball off centre (slip ${r1(z0.slip, 1000)}) and PageDown held 1.2 s: auto-rudder ${r1(z0.auto, 1000)} → ${r1(z1.auto, 1000)}, rudder ${r1(z0.ped, 1000)} → ${r1(z1.ped, 1000)}, throttle ${r1(z0.thr, 100)} → ${r1(z1.thr, 100)}`);
    await pg.click('[data-pause]');
    await ev(pg, () => window.__sim.input({ yoke: [0, 0] }));
    await clean(pg, tag);
    await pg.context().close();
  }

  // ================================================================ a phone, a subscriber: upright, then turned
  {
    const tag = '390x844';
    const pg = await open({ w: 390, h: 844, paid: true, touch: true });
    await pg.waitForSelector('[data-fly="lineup"]', { timeout: 30000 });
    await pg.tap('[data-fly="lineup"]');
    await pg.waitForFunction('window.__flight.ready && window.__flight.screen === "flight"', null, { timeout: 60000 });
    await settle(pg, 45000);
    const up = () => ev(pg, () => { const c = document.querySelector('.fl-ctl'), st = document.querySelector('.fl-stage').getBoundingClientRect(), W = innerWidth;
      const zs = [...document.querySelectorAll('.fl-ctl [data-zone]')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
      return { fly: window.__flight.state().fly, t: window.__sim.state().t, held: window.__ck.state().held, ctl: !!c && !c.hidden, zones: zs.length, out: zs.filter((r) => r.left < -0.5 || r.right > W + 0.5 || r.bottom > st.bottom + 0.5).length,
        turn: /أدر الهاتف/.test(document.querySelector('.fl-app').innerText), wide: document.documentElement.scrollWidth, st: { w: st.width, h: st.height } }; });
    const r0 = await up(); await pg.waitForTimeout(700); const r1b = await up();
    ok(!r0.turn && !r0.fly.paused && !r0.held && r1b.t > r0.t && r0.ctl && r0.zones >= 3 && !r0.out && r0.wide === 390 && r0.st.w === 390,
      `${tag} upright: the flight runs (t ${r1(r0.t, 1000)} → ${r1(r1b.t, 1000)}), no word to turn the phone, ${r0.zones} drag zones, all in the frame, nothing wider than it`);
    await pg.screenshot({ path: path.join(SHOTS, `free-phone-upright-${tag}.png`) });
    // the drawer on an upright phone: a sheet of at most 45 % under the scene, which stays in sight over it
    await pg.tap('[data-panel]'); await pg.waitForTimeout(500);
    const dr = await ev(pg, () => { const p = document.querySelector('.fl-panel').getBoundingClientRect(), s = document.querySelector('.fl-stage').getBoundingClientRect(); return { h: p.height, w: p.width, top: p.top, stage: s.bottom, sh: s.height, open: window.__flight.drawer() }; });
    ok(dr.open && dr.h <= 844 * 0.45 + 1 && dr.w === 390 && dr.stage <= dr.top + 1 && dr.sh > 300, `${tag} the drawer: a sheet of ${Math.round(dr.h)} px (${r1((dr.h / 844) * 100)} % of the frame) under a scene of ${Math.round(dr.sh)} px`);
    await pg.screenshot({ path: path.join(SHOTS, `free-phone-drawer-${tag}.png`) });
    await pg.tap('[data-panel]'); await pg.waitForTimeout(300);
    await ev(pg, () => { window.__gl0 = window.__flight.renderer; });
    await pg.setViewportSize({ width: 844, height: 390 }); await pg.waitForTimeout(800);
    const a = await up();
    await pg.waitForTimeout(800);
    const t2 = await ev(pg, () => window.__sim.state().t), same = await ev(pg, () => window.__gl0 === window.__flight.renderer);
    ok(!a.fly.paused && t2 > a.t && a.t > r1b.t && same && a.ctl && a.zones >= 3 && a.fly.quality === 'low',
      `844x390 turned: the same flight goes on (t ${r1(a.t, 1000)} → ${r1(t2, 1000)}, the same renderer ${same}), the overlay with ${a.zones} drag zones, quality ${a.fly.quality}`);
    await settle(pg, 45000);
    const ra = await reachOff(pg);   // and every one of them at least 44 px
    const small = () => ev(pg, () => [...document.querySelectorAll('.fl-ctl button, .fl-ctl [data-zone]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 44 || r.height < 44); }).map((e) => e.dataset.act || e.dataset.hold || e.dataset.zone));
    const sm = await small();
    ok(ra.ok && !sm.length, `844x390: the touch controls: ${ra.text}; controls under 44 px: ${sm.join(', ') || 'none'}`);
    await pg.screenshot({ path: path.join(SHOTS, `free-phone-landscape-844x390.png`) });
    // ---- the «slower than real time» badge (ق161, ق200), twice: with the test holding the frame clock (each frame comes when the test
    // asks for it and says how long after the last one: what the badge does is then the page's own arithmetic, on any host), then on
    // the real clock, judged against the pace the page really had
    const slowRead = () => ev(pg, () => { const b = document.querySelector('[data-slow]'), r = b.getBoundingClientRect(), st = document.querySelector('.fl-stage').getBoundingClientRect(), hit = (e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.left < r.right && r.left < q.right && q.top < r.bottom && r.top < q.bottom; };
      return { slow: window.__flight.state().fly.slow, hidden: b.hidden, shown: !b.hidden && r.width > 0, text: b.textContent, en: b.dataset.en, role: b.getAttribute('role'),
        inStage: r.left >= st.left && r.right <= st.right && r.top >= st.top && r.bottom <= st.bottom && ![...document.querySelectorAll('.fl-ctl [data-zone], .fl-ctl button')].some(hit), t: window.__sim.state().t }; });
    await ev(pg, () => {   // the clock: requestAnimationFrame of the page keeps the callbacks, clk.run([ms, …]) plays one frame per entry
      const c = (window.__clk = { raf: window.requestAnimationFrame, q: [], t: 0, seen: [] });
      window.requestAnimationFrame = (f) => { c.q.push(f); return 1e9 + c.q.length; };
      const badge = document.querySelector('[data-slow]');
      c.run = (list) => { const out = []; for (const ms of list) { c.t += ms; for (const f of c.q.splice(0)) f(c.t); out.push(!badge.hidden); } return out; };
      c.free = () => { window.requestAnimationFrame = c.raf; for (const f of c.q.splice(0)) c.raf.call(window, f); };
    });
    await pg.waitForFunction(() => window.__clk.q.length > 0, null, { timeout: 30000, polling: 50 });
    const rep = (n, ms) => Array(n).fill(ms), first = (a) => a.indexOf(true) + 1;
    const clk = await ev(pg, ({ warm, ...runs }) => {
      const c = window.__clk; c.t = performance.now();
      window.__sim.pause(); c.run([16]); window.__sim.resume();   // a pause forgets the pace before it (the frames the host gave)
      const out = { warm: c.run(warm) };
      for (const [k, list] of Object.entries(runs)) { const t0 = window.__sim.state().t; out[k] = c.run(list); out[k + '_s'] = window.__sim.state().t - t0; }
      return out;
    }, { warm: rep(12, 50),
      real: rep(44, 50),                                        // 2.2 s at 20 frames a second: 6 steps of 1/120 s a frame, real time
      edge: rep(32, 72),                                        // 2.3 s of 72 ms frames: 8 steps (66.7 ms), 0.93 of real time: over game.slow_ratio
      hitch: [...rep(10, 140), ...rep(12, 50), ...rep(10, 140), ...rep(12, 50)],   // 1.4 s slow (1.9 s as the half-second window sees it), 0.6 s fine, twice: never game.slow_s in a row
      slow: rep(20, 140) });                                    // 2.8 s of 140 ms frames: 8 steps, 0.48 of real time
    const sw2 = await slowRead();
    await pg.screenshot({ path: path.join(SHOTS, `free-slow-badge-844x390.png`) });
    const back = await ev(pg, (l) => window.__clk.run(l), rep(12, 50)), sw3 = await slowRead();
    ok(!clk.real.includes(true) && !clk.edge.includes(true) && !clk.hitch.includes(true) && Math.abs(clk.real_s - 2.2) < 0.02 && Math.abs(clk.edge_s / 2.304 - 0.926) < 0.02,
      `844x390 the slow badge on a held clock: hidden for ${r1(clk.real_s, 100)} s of flight in 2.2 s (50 ms frames), hidden at ${r1(clk.edge_s / 2.304, 100)} of real time (72 ms frames), hidden over two slow spells of 1.4 s with a break (shown in ${[clk.real, clk.edge, clk.hitch].map((x) => x.filter(Boolean).length).join(' / ')} frames)`);
    // the row's 2 s: the 15th frame of 140 ms is the first at or past them (14 × 0.14 = 1.96 s, 15 × 0.14 = 2.1 s)
    ok(first(clk.slow) === 15 && clk.slow.slice(14).every(Boolean) && sw2.shown && sw2.slow && /أبطأ من الحقيقي/.test(sw2.text) && /slower than real time/i.test(sw2.en) && sw2.role === 'status' && sw2.inStage,
      `844x390 140 ms frames (${r1(clk.slow_s, 100)} s of flight in 2.8 s): the badge «${sw2.text}» (${sw2.en}) from frame ${first(clk.slow)} (${r1(first(clk.slow) * 0.14, 100)} s, game.slow_s) on, over the scene (role ${sw2.role}, clear of the flight's controls ${sw2.inStage})`);
    ok(first(back.map((x) => !x)) <= 11 && sw3.hidden && !sw3.slow, `844x390 the frames fast again: the badge gone after ${r1(first(back.map((x) => !x)) * 0.05, 100)} s (the pace is read over half a second)`);
    // on the real clock, whatever the host's speed: the badge's own rule (sim pace over the last half second under game.slow_ratio for
    // game.slow_s in a row, ق161), read from the frames as they came. Shown if every half second of the last 2.5 s was clearly slow, hidden
    // if one in the last 1.5 s was clearly not, or the last; in between (within 0.05 of the ratio) either is right. The mean of the
    // last seconds says nothing of that on a host whose pace goes up and down (ق220): the exact edges are the held clock's, above
    const live = await ev(pg, () => new Promise((done) => {
      window.__clk.free();
      const b = document.querySelector('[data-slow]'), t0 = performance.now(), log = [];
      const step = () => { const now = performance.now(); log.push([now, window.__sim.state().t, !b.hidden]); if (now - t0 < 5000 || log.length < 12) requestAnimationFrame(step); else done(log); };
      requestAnimationFrame(step);
    }));
    { const end = live[live.length - 1], n = live.length - 1, RATIO = 0.9, D = 0.05;
      const pace = live.map((x, k) => { let m = k; while (m > 0 && x[0] - live[m][0] < 500) m--; return x[0] - live[m][0] >= 500 ? { ago: end[0] - x[0], r: (x[1] - live[m][1]) / ((x[0] - live[m][0]) / 1000) } : null; }).slice(0, -1).filter(Boolean);   // without the last frame: the page may not have judged it yet
      const last = pace[pace.length - 1].r, lately = (ms) => pace.filter((x) => x.ago <= ms).map((x) => x.r), hi = Math.max(...lately(2500)), hi15 = Math.max(...lately(1500));
      const must = hi < RATIO - D ? true : last > RATIO + D || hi15 > RATIO + D ? false : null;
      ok(pace.length > 5 && (must === null || end[2] === must),
        `844x390 on the real clock: the pace over half a second went ${r1(Math.min(...lately(2500)), 100)}–${r1(hi, 100)} of real time in the last 2.5 s (${r1((n * 1000) / (end[0] - live[0][0]))} frames a second on this host), the badge ${end[2] ? 'shown' : 'hidden'} (${must === null ? 'either is right' : must ? 'it must show' : 'it must not'})`); }
    // a larger phone on its side (915x412): the same
    await pg.setViewportSize({ width: 915, height: 412 }); await pg.waitForTimeout(800);
    const rc = await reachOff(pg), sm2 = await small();
    ok(rc.ok && !sm2.length, `915x412: the touch controls: ${rc.text}; controls under 44 px: ${sm2.join(', ') || 'none'}`);
    await pg.screenshot({ path: path.join(SHOTS, `free-phone-landscape-915x412.png`) });
    await pg.setViewportSize({ width: 844, height: 390 }); await pg.waitForTimeout(500);
    // a toast on show (the camera's, 1.5 s) when the phone is turned upright: the flight and its words go on
    await pg.keyboard.press('KeyC'); await pg.waitForTimeout(150);
    const said = () => ev(pg, () => { const t = document.querySelector('.fl-toast'); return { on: !!t && 'on' in t.dataset, text: t ? t.textContent : '', t: window.__sim.state().t, paused: window.__sim.paused }; });
    const rt0 = await said();
    await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(500);
    const b2 = await said();
    ok(rt0.on && !b2.paused && b2.t > rt0.t, `${tag} upright again: the flight never stopped (t ${r1(rt0.t, 1000)} → ${r1(b2.t, 1000)}), the toast «${rt0.text}»`);
    await pg.tap('[data-leave]');
    await pg.waitForFunction('window.__flight.screen === "start"', null, { timeout: 15000 }).catch(() => {});
    ok((await ev(pg, () => window.__flight.screen)) === 'start', `${tag} «رجوع» of the bar: the start screen`);
    // the cockpit upright, in «استكشاف»: held where it stands, its systems running
    await pg.tap('[data-enter]');
    await pg.waitForFunction('window.__flight.ready && window.__flight.screen === "cockpit"', null, { timeout: 60000 });
    const cp = () => ev(pg, () => ({ view: window.__ck.state().view, held: window.__ck.state().held, hits: document.querySelectorAll('.fl-hitlayer button').length, t: window.__sim.state().t, rpm: window.__flight.sys.out.eng.rpm, gs: window.__sim.state().gs, frames: window.__flight.state().frames }));
    const c0 = await cp(); await ev(pg, () => window.__flight.set('throttle', 0.6)); await pg.waitForTimeout(2500); const c1 = await cp();
    ok(c0.view === 'explore' && c0.held && c1.held && c0.hits > 5 && c1.rpm > c0.rpm + 300 && c1.t === c0.t, `${tag} the cockpit upright in «استكشاف»: held (${c0.held}), ${c0.hits} hit buttons; the throttle opened: the engine goes ${Math.round(c0.rpm)} → ${Math.round(c1.rpm)} RPM and the aircraft stays where it is (flight time ${r1(c0.t, 100)} → ${r1(c1.t, 100)} s)`);
    await clean(pg, tag);
    await pg.context().close();
  }

  // ================================================================ a visitor
  {
    const tag = 'visitor';
    const pg = await open({ w: 1280, h: 800, paid: false });
    await pg.waitForSelector('.fl-flylock', { timeout: 30000 });
    const v = await ev(pg, () => ({ starts: document.querySelectorAll('[data-fly]').length, buy: !!document.querySelector('.fl-flylock a[href="/account/?next=%2Fc172%2Fflight%2F#code"]'), enter: !!document.querySelector('[data-enter]'), screen: window.__flight.screen }));
    ok(v.starts === 0 && v.buy && v.enter && v.screen === 'start', `${tag}: the lock with the link to the code box, no start button, the free cockpit card`);
    await pg.screenshot({ path: path.join(SHOTS, `free-visitor-${tag}.png`) });
    await ev(pg, () => { location.hash = '#fly-lineup'; });
    await pg.waitForTimeout(1500);
    const h = await ev(pg, () => ({ screen: window.__flight.screen, hash: location.hash }));
    ok(h.screen === 'start' && h.hash !== '#fly-lineup', `${tag}: #fly-lineup stays on the start screen (hash «${h.hash}»)`);
    // the cockpit is free: «طيران» and «قائمة الفحص» are a lock over the scene, which stays held and as it was; its way out, then Escape
    await pg.click('[data-enter]');
    await pg.waitForFunction('window.__flight.ready && window.__flight.screen === "cockpit"', null, { timeout: 60000 });
    for (const [view, shut] of [['fly', 'x'], ['check', 'esc']]) {
      await pg.click(`.fl-views [data-view="${view}"]`); await pg.waitForTimeout(250);
      const l = await ev(pg, () => { const o = document.querySelector('.fl-over'); return { name: window.__flight.over(), text: o.innerText, code: !!o.querySelector('a[href="/account/?next=%2Fc172%2Fflight%2F#code"]'), view: window.__ck.state().view, held: window.__ck.state().held, inert: document.querySelector('.fl-stage').inert, canvas: !!document.querySelector('.fl-canvas') }; });
      ok(l.name === 'lock' && l.code && /عندي كود/.test(l.text) && l.view === 'explore' && l.held && l.inert && l.canvas, `${tag}: «${view}» is a lock over the scene (${l.name}, the code's link ${l.code}), still in «${l.view}», held ${l.held}`);
      if (view === 'fly') await pg.screenshot({ path: path.join(SHOTS, `free-visitor-lock.png`) });
      if (shut === 'x') await pg.click('[data-over-x]'); else await pg.keyboard.press('Escape');
      await pg.waitForTimeout(200);
      ok(await ev(pg, () => window.__flight.over() === null && !document.querySelector('.fl-stage').inert), `${tag}: the lock closed by ${shut === 'x' ? '«رجوع للقمرة»' : 'Escape'}, the scene free again`);
    }
    ok(await ev(pg, () => window.__flight.fly('lineup') === false && window.__ck.state().view === 'explore'), `${tag}: __flight.fly() refused`);
    ok(pg._ck === 0, `${tag}: no /api/cockpit/1 request`);
    await clean(pg, tag);
    await pg.context().close();
  }

  await b.close(); srv.close();
  oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  console.log(`screenshots: ${SHOTS}`);
  console.log(fails.length ? `FLIGHT FREE FAILED: ${fails.length}` : `FLIGHT FREE OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x)); for (const m of LAST_ERRS) console.log('page error:', m); console.error(e); process.exit(1); });
