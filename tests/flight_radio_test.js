// The radio calls on /c172/flight/ in Chromium (SwiftShader) (Phase 6, M8; decisions ق167–ق168; docs/flight-contract.md «Phase 6,
// lane B part 2»). A subscriber (stubbed /api/auth/me) opens #fly-ramp_run (engine running, avionics on) at 1280x800 with the mouse
// and at 844x390 (a phone on its side) with touch, both at deviceScaleFactor 2:
//   - the radio button sits in the flight bar (≥ 44 px); a real tap opens the card: the home field (XSDR, towered), its ground
//     station and frequency, the COM the audio panel transmits on, the field's calls (≥ 44 px) with the one that comes next marked,
//     the paid words from GET /api/cockpit/1 — placeholders here, never the paid text — filled with the slots (no brace left)
//   - the card's talk key held by a real press (mouse down / a finger down) for more than game.radio.ptt_min_s: the real radios
//     transmit (sys.out.av.radio.tx on) on COM1; on the ATIS frequency the station does not hear it (wrong_freq, no reply); tuned to
//     the ground frequency with the real COM knobs and the transfer key, it does (ok) and the station's reply comes back on the
//     radios (out.audio.heard: radio_heard) and into the log; a short press is «short»; the COM1 breaker out is «no_power»
//   - the tower closed: the calls become the CTAF's, on the tower frequency (AIM 4-1-9); the close key and Escape close the card
//   - no console error, no request to another host
// Frame times under SwiftShader are not GPU numbers. Stubs: /api/auth/me, /api/progress, /api/cockpit/1.
// usage: node tests/flight_radio_test.js  (FLIGHT_SHOTS=<dir> keeps the shots; run it under flock with the other browser tests)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), url = require('url');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
const SIZES = [{ w: 1280, h: 800, touch: false }, { w: 844, h: 390, touch: true }];
const { SOLO, reveal } = require('./lib/ck_page.cjs');
const oks = [], fails = [];
const ok = (c, m) => (c ? oks : fails).push(m);

(async () => {
  const RC = await import(url.pathToFileURL(path.join(ROOT, 'sim/radio_calls.js')).href);
  const RV = await import(url.pathToFileURL(path.join(ROOT, 'site/v2/flight/radio_view.js')).href);
  const { CALLS, REPLIES, CALL_IDS, REPLY_IDS } = RC, WHY = RV.WHY_AR;
  // the paid words as placeholders: the field names of content/c172/cockpit-modes.json flight_radio, the public ids and slots of
  // sim/radio_calls.js (each placeholder uses exactly its call's slots, as the real templates do)
  const ph = (pre, id, slots) => `${pre} ${id} ${slots.map((s) => `{${s}}`).join(' | ')}`;
  const STUB = { flight_radio: { radio_intro_ar: 'مقدمة تجريبية', radio_intro_en: 'Placeholder intro', calls: {}, replies: {} } };
  for (const id of CALL_IDS) STUB.flight_radio.calls[id] = { radio_tx_en: ph('Test call', id, CALLS[id].slots), radio_tx_ar: ph('نداء تجريبي', id, CALLS[id].slots), radio_why_ar: `سبب تجريبي ${id}`, radio_why_en: `Placeholder why ${id}` };
  for (const id of REPLY_IDS) STUB.flight_radio.replies[id] = { radio_tx_en: ph('Test reply', id, REPLIES[id].slots), radio_tx_ar: ph('رد تجريبي', id, REPLIES[id].slots), radio_why_ar: `سبب تجريبي ${id}`, radio_why_en: `Placeholder why ${id}` };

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

  for (const sz of SIZES) {
    const tag = `${sz.w}x${sz.h}`;
    const ctx = await b.newContext({ viewport: { width: sz.w, height: sz.h }, isMobile: sz.touch, hasTouch: sz.touch, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const pg = await ctx.newPage();
    const cdp = sz.touch ? await ctx.newCDPSession(pg) : null;
    const errs = [], far = []; let ck = 0, shotN = 0;
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    pg.on('request', (q) => { const u = q.url(); if (!u.startsWith(U) && !/^(data|blob|about):/.test(u)) far.push(u.slice(0, 120)); });
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PAID_ME) }));
    await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
    await pg.route('**/api/cockpit/1', (r) => { ck++; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ modes: STUB, facts: {} }) }); });
    const ev = (f, a) => pg.evaluate(f, a);
    const press = async (x, y) => { if (sz.touch) await pg.touchscreen.tap(x, y); else await pg.mouse.click(x, y); };
    const pressSel = async (sel) => { if (sel !== '[data-panel]') await reveal(pg, sel, pressSel); await ev((q) => { const e = document.querySelector(q); if (e && e.closest('.fl-radio')) e.scrollIntoView({ block: 'center' }); }, sel); const bb = await pg.locator(sel).first().boundingBox(); if (!bb) return false; await press(bb.x + bb.width / 2, bb.y + bb.height / 2); return true; };
    const frames = async (n = 3) => { const f0 = await ev(() => window.__flight.state().frames); await pg.waitForFunction((f) => window.__flight.state().frames >= f, f0 + n, { timeout: 30000 }).catch(() => {}); };
    const simT = () => ev(() => window.__sim.state().t);
    const shot = async (name) => { shotN++; await pg.screenshot({ path: path.join(SHOTS, `radio-${tag}-${shotN}-${name}.png`) }); };
    // the card's talk key held for `sec` seconds of simulated time by a real press: the mouse button, or a finger (CDP touch events:
    // Playwright's touchscreen only taps); what the radios do while it is held, then the events after the release
    async function hold(sec) {
      const bb = await pg.locator('[data-rptt]').first().boundingBox();
      const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2, t0 = await simT();
      if (sz.touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      else { await pg.mouse.move(x, y); await pg.mouse.down(); }
      await pg.waitForFunction((t) => window.__sim.state().t >= t, t0 + sec, { timeout: 60000 }).catch(() => {});
      const during = await ev(() => { const F = window.__flight, R = F.sys.out.av.radio; return { tx: { ...R.tx }, ptt: F.radio.state().ptt, on: document.querySelector('[data-rptt]').hasAttribute('data-on') }; });
      if (sz.touch) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      else await pg.mouse.up();
      await frames(3);
      const after = await ev(() => { const F = window.__flight; return { ev: F.radio.events(), st: F.radio.state(), status: document.querySelector('[data-rst]').textContent, tx: { ...F.sys.out.av.radio.tx } }; });
      return { during, ...after, held: (await simT()) - t0 };
    }
    // tune COM1's standby with the real knobs (outer: MHz, inner: kHz), one click a frame, then the transfer key
    async function tune(mhz) {
      const kk = (x) => Math.round(Number(x) * 1000), want = kk(mhz);
      for (let i = 0; i < 80; i++) {
        const s = await ev(() => window.__flight.sys.out.av.radio.com1.stby), k = kk(s);
        if (Math.abs(k - want) <= 2) break;
        const dM = Math.floor(want / 1000) - Math.floor(k / 1000);
        await ev(([id, n]) => window.__flight.turn(id, n), dM ? ['com_outer', Math.sign(dM)] : ['com_inner', Math.sign(want - k)]);
        await frames(1);
      }
      await ev(() => window.__flight.press('com_ff')); await frames(3);
      return ev(() => { const c = window.__flight.sys.out.av.radio.com1; return { act: c.act, stby: c.stby }; });
    }
    try {
      await pg.goto(U + SOLO + '#fly-ramp_run');
      await pg.waitForFunction('window.__flight && window.__flight.ready && window.__flight.screen === "flight"', null, { timeout: 90000 });
      await pg.waitForFunction('window.__flight.state().fly.world.pending === 0', null, { timeout: 90000 }).catch(() => {});
      await frames(3);
      // ---- the radio button and the card
      await reveal(pg, '[data-radio]', pressSel);
      const b0 = await ev(() => { const F = window.__flight, e = document.querySelector('[data-radio]'), r = e.getBoundingClientRect(); return { has: !!F.radio, hidden: e.hidden, w: r.width, h: r.height, info: F.radio && F.radio.info(), com1: { ...F.sys.out.av.radio.com1 }, mic: F.sys.out.av.audio.mic }; });
      ok(b0.has && !b0.hidden && b0.w >= 44 && b0.h >= 44, `${tag} the radio button in the drawer: shown, ${b0.w}x${b0.h} px`);
      ok(b0.info && b0.info.apt === 'XSDR' && b0.info.kind === 'towered' && b0.info.place === 'ramp' && b0.com1.powered && b0.mic === 'COM1',
        `${tag} at the ramp: field ${b0.info && b0.info.apt}, ${b0.info && b0.info.kind}, at the ${b0.info && b0.info.place}; COM1 ${b0.com1.act} powered ${b0.com1.powered}, MIC ${b0.mic}`);
      await pressSel('[data-radio]');
      await pg.waitForFunction('window.__flight.radio.isOpen && window.__flight.radio.words()', null, { timeout: 15000 }).catch(() => {});
      await frames(3);
      const c0 = await ev(() => {
        const F = window.__flight, el = document.querySelector('.fl-radio'), r = el.getBoundingClientRect(), st = document.querySelector('.fl-stage').getBoundingClientRect();
        const sz2 = (q) => [...el.querySelectorAll(q)].map((e) => { const b2 = e.getBoundingClientRect(); return Math.min(b2.width, b2.height); });
        return { open: F.radio.isOpen, shown: !el.hidden, pressed: document.querySelector('[data-radio]').getAttribute('aria-pressed'), inside: r.left >= st.left - 0.5 && r.right <= st.right + 0.5 && r.top >= st.top - 0.5 && r.bottom <= st.bottom + 0.5,
          calls: [...el.querySelectorAll('[data-rcall]')].map((e) => e.dataset.rcall), next: (el.querySelector('[data-rcall][data-next]') || {}).dataset?.rcall || null,
          callMin: Math.min(...sz2('[data-rcall]')), ptt: sz2('[data-rptt]')[0] || 0, pttSeen: (() => { const k = el.querySelector('[data-rptt]').getBoundingClientRect(), h = document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2); return !!h && !!h.closest('[data-rptt]'); })(), com: (el.querySelector('[data-rcom]') || {}).dataset?.rcom || null, field: el.querySelector('.fl-radio-field').textContent, dir: el.dir, lang: el.lang };
      });
      ok(c0.open && c0.shown && c0.pressed === 'true' && c0.inside && c0.dir === 'rtl' && c0.lang === 'ar', `${tag} a tap on the radio button: the card open (${c0.pressed}), inside the stage ${c0.inside}, ${c0.dir}/${c0.lang}`);
      ok(ck > 0, `${tag} the card's words asked from /api/cockpit/1 (${ck})`);
      ok(JSON.stringify(c0.calls) === JSON.stringify(['taxi_req', 'ready', 'crosswind', 'downwind', 'base', 'final', 'clear_rwy']) && c0.next === 'taxi_req',
        `${tag} the towered field's calls (${c0.calls.join(', ')}), next: ${c0.next}`);
      ok(c0.callMin >= 44 && c0.ptt >= 44, `${tag} the calls and the talk key are touch targets: ${Math.round(c0.callMin)} and ${Math.round(c0.ptt)} px`);
      ok(c0.pttSeen, `${tag} the talk key in sight without scrolling the card (the element at its centre is the key): ${c0.pttSeen}`);
      ok(c0.com === 'other' && /121\.85/.test(c0.field), `${tag} the ground station on 121.85 (${c0.field.replace(/\s+/g, ' ').trim()}); COM1 on another frequency: ${c0.com}`);
      await pressSel('[data-rcall="taxi_req"]'); await frames(3);
      const s0 = await ev(() => { const el = document.querySelector('.fl-radio'), say = el.querySelector('.fl-radio-say'); return { sel: window.__flight.radio.selected, pressed: el.querySelector('[data-rcall="taxi_req"]').getAttribute('aria-pressed'), say: say ? say.textContent : null, dir: say && say.dir, ar: (el.querySelector('.fl-radio-ar') || {}).textContent || '', why: (el.querySelector('.fl-radio-why') || {}).textContent || '' }; });
      ok(s0.sel === 'taxi_req' && s0.pressed === 'true' && s0.say && s0.say.startsWith('Test call taxi_req ') && !/[{}]/.test(s0.say) && s0.say.includes('Sidra Ground') && s0.dir === 'ltr',
        `${tag} the taxi request chosen: the phrase «${s0.say}» (ltr, slots filled)`);
      ok(s0.ar.includes('نداء تجريبي taxi_req') && !/[{}]/.test(s0.ar) && s0.why.includes('سبب تجريبي taxi_req'), `${tag} its Arabic meaning and why (placeholders), slots filled`);
      const p0 = await ev(() => { const el = document.querySelector('.fl-radio').getBoundingClientRect(), a = document.querySelector('.fl-radio-say').getBoundingClientRect(), k = document.querySelector('.fl-radio-tx').getBoundingClientRect(); return { top: Math.round(a.top - el.top), bottom: Math.round(a.bottom - el.top), key: Math.round(k.top - el.top), under: !!(document.elementFromPoint(el.left + el.width / 2, el.bottom - 5) || document.body).closest('.fl-radio-calls, .fl-radio-say, .fl-radio-ar, .fl-radio-why'), h: Math.round(el.height) }; });
      ok(p0.top >= 0 && p0.bottom <= p0.key && !p0.under, `${tag} the phrase to say in sight above the talk key: at ${p0.top}–${p0.bottom}, the key's strip from ${p0.key} of ${p0.h} px, a call or its words peeping out under it ${p0.under}`);
      await shot('card');
      // ---- on the ATIS frequency: transmitted, not heard
      const h1 = await hold(1.4);
      const e1 = h1.ev.find((e) => e.kind === 'radio_call');
      ok(h1.during.tx.on && h1.during.tx.com === 'COM1' && Math.abs(h1.during.tx.mhz - b0.com1.act) < 0.002 && h1.during.ptt && h1.during.on,
        `${tag} the talk key held ${h1.held.toFixed(2)} s: the radios transmit (${JSON.stringify(h1.during.tx)}), the key lit ${h1.during.on}`);
      ok(e1 && e1.id === 'taxi_req' && e1.why === 'wrong_freq' && !e1.heard && !h1.st.due.length && h1.status === WHY.wrong_freq && !h1.tx.on,
        `${tag} on ${b0.com1.act}: «${e1 && e1.why}», heard ${e1 && e1.heard}, no reply due (${h1.st.due.length}), the card says «${h1.status}», transmit off after release ${!h1.tx.on}`);
      // ---- tuned to the ground frequency with the real knobs and the transfer key
      const tu = await tune(121.85); await frames(4);
      const c1 = await ev(() => (document.querySelector('.fl-radio [data-rcom]') || {}).dataset?.rcom || null);
      ok(Math.abs(tu.act - 121.85) < 0.002 && c1 === 'ok', `${tag} COM1 tuned with the knobs and swapped: active ${tu.act}, standby ${tu.stby}; the card: ${c1}`);
      const h2 = await hold(1.4);
      const e2 = h2.ev.find((e) => e.kind === 'radio_call');
      ok(e2 && e2.id === 'taxi_req' && e2.heard && e2.why === 'ok' && Math.abs(e2.mhz - 121.85) < 0.002 && h2.st.due.length === 1 && h2.st.due[0].id === 'taxi_clr' && h2.status === WHY.ok,
        `${tag} on 121.85: «${e2 && e2.why}», heard ${e2 && e2.heard}, the reply due: ${h2.st.due.map((d) => d.id).join(', ')}, the card says «${h2.status}»`);
      // the reply: on the radios (env.radioMessages) and heard on COM1 (out.audio.heard), then in the log
      const got = [];
      const tEnd = (await simT()) + 12;
      while ((await simT()) < tEnd && !got.some((e) => e.kind === 'radio_heard')) { await frames(2); got.push(...await ev(() => window.__flight.radio.events())); }
      const hd = got.find((e) => e.kind === 'radio_heard');
      ok(hd && hd.id === 'taxi_clr' && hd.com === 'COM1' && Math.abs(hd.mhz - 121.85) < 0.002, `${tag} the ground station's reply heard on the radios: ${hd ? `${hd.id} on ${hd.com} ${hd.mhz}` : 'not heard in 12 s'}`);
      await frames(4);
      const l1 = await ev(() => { const L = document.querySelector('.fl-radio [data-rlog]'), li = [...L.querySelectorAll('.fl-radio-li')]; return { n: li.length, first: li[0] && { dir: li[0].dataset.dir, heard: li[0].dataset.heard, en: (li[0].querySelector('.fl-radio-li-en') || {}).textContent || '' }, log: window.__flight.radio.log().map((e) => `${e.dir}:${e.id}:${e.why}`) }; });
      ok(l1.first && l1.first.dir === 'rx' && l1.first.heard === '1' && l1.first.en.startsWith('Test reply taxi_clr ') && !/[{}]/.test(l1.first.en) && l1.n === 3,
        `${tag} the log, newest first: ${l1.n} entries (${l1.log.join(', ')}); the reply «${l1.first && l1.first.en}»`);
      await shot('reply');
      // ---- a short press (the keyboard on the computer, a tap on the phone): «short», no reply
      if (sz.touch) { await pressSel('[data-rptt]'); await frames(3); }
      else { await pg.locator('[data-rptt]').focus(); await pg.keyboard.down(' '); await frames(2); await pg.keyboard.up(' '); await frames(3); }
      const e3 = (await ev(() => window.__flight.radio.events())).find((e) => e.kind === 'radio_call');
      ok(e3 && e3.why === 'short' && !e3.heard, `${tag} a short ${sz.touch ? 'tap' : 'Space press'} on the talk key: «${e3 && e3.why}» (${e3 && e3.dur_s} s)`);
      // ---- the COM1 breaker out: nothing goes out
      await ev(() => window.__flight.set('cb_ess_comm1', 'OUT')); await frames(4);
      const h4 = await hold(1.4);
      const e4 = h4.ev.find((e) => e.kind === 'radio_call');
      ok(e4 && e4.why === 'no_power' && !e4.heard && !h4.during.tx.on && h4.status === WHY.no_power, `${tag} the COM1 breaker out: transmit ${h4.during.tx.on}, «${e4 && e4.why}», the card says «${h4.status}»`);
      const h4h = await ev(() => ((document.querySelector('.fl-radio-li .fl-radio-li-h') || {}).textContent || ''));
      ok(/—/.test(h4h) && !/0\.00/.test(h4h), `${tag} the log says no frequency for a call that never went out: «${h4h}»`);
      await ev(() => window.__flight.set('cb_ess_comm1', 'IN')); await frames(4);
      // ---- the tower closed: the CTAF on the tower frequency
      await pressSel('[data-rtower]'); await frames(3);
      const c2 = await ev(() => { const F = window.__flight, el = document.querySelector('.fl-radio'); return { tower: F.radio.tower(), pressed: el.querySelector('[data-rtower]').getAttribute('aria-pressed'), info: F.radio.info(), calls: [...el.querySelectorAll('[data-rcall]')].map((e) => e.dataset.rcall), field: el.querySelector('.fl-radio-field').textContent }; });
      ok(!c2.tower && c2.pressed === 'false' && c2.info.kind === 'ctaf' && c2.info.stations.ctaf && Math.abs(c2.info.stations.ctaf.mhz - 118.5) < 0.002 && c2.calls[0] === 'ctaf_taxi' && !c2.calls.includes('taxi_req') && /118\.5/.test(c2.field),
        `${tag} the tower closed (${c2.pressed}): ${c2.info.kind} on ${c2.info.stations.ctaf && c2.info.stations.ctaf.mhz} (${c2.calls.join(', ')})`);
      await pressSel('[data-rcall="ctaf_taxi"]'); await frames(3);
      const s2 = await ev(() => (document.querySelector('.fl-radio-say') || {}).textContent || '');
      ok(s2.startsWith('Test call ctaf_taxi Sidra | ') && !/[{}]/.test(s2) && s2.endsWith('| two seven'), `${tag} the CTAF taxi call: «${s2}»`);
      await shot('ctaf');
      await pressSel('[data-rtower]'); await frames(2);
      // ---- closing: the close key, then Escape
      await pressSel('[data-rclose]'); await frames(2);
      const x1 = await ev(() => ({ open: window.__flight.radio.isOpen, hidden: document.querySelector('.fl-radio').hidden, pressed: document.querySelector('[data-radio]').getAttribute('aria-pressed'), focus: document.activeElement && document.activeElement.hasAttribute(document.querySelector('.fl-panel').hidden ? 'data-panel' : 'data-radio') }));
      ok(!x1.open && x1.hidden && x1.pressed === 'false' && x1.focus, `${tag} the close key: closed, the bar button not pressed, focus back on it ${x1.focus}`);
      if (!sz.touch) {
        await pressSel('[data-radio]'); await frames(3);
        await pg.keyboard.press('Escape'); await frames(2);
        const x2 = await ev(() => ({ open: window.__flight.radio.isOpen, hidden: document.querySelector('.fl-radio').hidden }));
        ok(!x2.open && x2.hidden, `${tag} Escape closes the card`);
      }
      // ---- the news and the card (ق203): a toast on show goes when the card opens; the news that come while it is open are read
      // beside it, never over it
      const news = () => ev(() => { const t = document.querySelector('.fl-toast[data-on]'), r = t && t.getBoundingClientRect(), c = document.querySelector('.fl-radio').getBoundingClientRect(); return r && r.width ? { text: t.textContent.slice(0, 60), over: r.left < c.right && c.left < r.right && r.top < c.bottom && c.top < r.bottom, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, at: [r.left, r.top, r.right, r.bottom].map(Math.round) } : null; });
      const shown = () => pg.waitForFunction('document.querySelector(".fl-toast[data-on]")', null, { timeout: 15000, polling: 20 }).catch(() => {});
      await pg.waitForFunction('!document.querySelector(".fl-toast[data-on]")', null, { timeout: 15000 }).catch(() => {});
      await ev(() => { window.__flight.set('master_bat', 'OFF'); window.__flight.set('master_alt', 'OFF'); }); await shown();
      const n0 = await ev(() => { const on = () => !!document.querySelector('.fl-toast[data-on]'), before = on(); window.__flight.radio.open(); return { before, after: on(), open: window.__flight.radio.isOpen }; });
      ok(n0.before && n0.open && !n0.after, `${tag} a toast on show as the card opens: shown before ${n0.before}, after ${n0.after}`);
      await ev(() => { window.__flight.set('master_bat', 'ON'); window.__flight.set('master_alt', 'ON'); }); await shown();
      const n1 = await news();
      ok(n1 && !n1.over && n1.inside, `${tag} news with the card open: ${n1 ? `the toast at ${n1.at}, over the card ${n1.over}, on the screen ${n1.inside}` : 'no toast'}`);
      await shot('news');
    } catch (x) { ok(false, `${tag} threw: ${String(x && x.stack || x).slice(0, 400)}`); }
    ok(!errs.length, `${tag}: no console or page error ${errs.slice(0, 3).join(' | ')}`);
    ok(!far.length, `${tag}: no request to another host ${far.slice(0, 3).join(' ')}`);
    await ctx.close();
  }
  await b.close(); srv.close();
  for (const m of oks) console.log('ok   ' + m);
  for (const m of fails) console.log('FAIL ' + m);
  console.log(fails.length ? `RADIO FAILED: ${fails.length} of ${oks.length + fails.length}` : `RADIO OK: ${oks.length} checks`);
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
