// The hand on the controls of the 3D cockpit (site/v2/flight/drag3d.js) in Chromium (SwiftShader): a press on a control in the scene and a
// drag, with a real mouse at 1280x800 in «استكشف» and with real fingers (CDP touch events) at 844x390, a phone on its side, in «طيران».
//   - the wheel, the throttle, the mixture, the flap lever, the trim wheel, a pedal and a toe brake each: the value in sys.sw goes the way
//     the hand went, and the drawn part went with it on the screen; the levers stay where they are left, the wheel and the pedals spring back
//   - a knob turned up and round; the cursor shows what can be taken; a short tap still opens the card and moves nothing; a drag on the
//     empty scene still turns the head; the button that lies over the control takes the drag as the bare canvas does
//   - two fingers: the wheel and the throttle at once; a cancelled finger lets the wheel go; a drag opens no card and no sheet
//   - no console error, no request to another host
// usage: node tests/flight_drag_test.js  (FLIGHT_SHOTS=<dir> keeps the shots), after npm run build
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const { SOLO, PAID_ME, go } = require('./lib/ck_page.cjs');

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const SIZES = [{ w: 1280, h: 800, touch: false }, { w: 844, h: 390, touch: true }].filter((s) => !process.env.DRAG_SIZE || process.env.DRAG_SIZE === `${s.w}x${s.h}`);
const oks = [], fails = [], ok = (c, m) => (c ? oks : fails).push(m);
const r2 = (x) => (Array.isArray(x) ? x.map(r2) : typeof x === 'number' ? Math.round(x * 100) / 100 : x);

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

  for (const sz of SIZES) {
    const tag = `${sz.w}x${sz.h}`, ctx = await b.newContext({ viewport: { width: sz.w, height: sz.h }, isMobile: sz.touch, hasTouch: sz.touch, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const pg = await ctx.newPage(), cdp = sz.touch ? await ctx.newCDPSession(pg) : null, errs = [], far = [];
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    pg.on('request', (q) => { const u = q.url(); if (!u.startsWith(U) && !/^(data|blob|about):/.test(u)) far.push(u.slice(0, 120)); });
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PAID_ME) }));
    await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
    await pg.route('**/api/cockpit/1', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"modes":{},"facts":{}}' }));
    const ev = (f, a) => pg.evaluate(f, a), sw = (k) => ev((q) => window.__flight.sys.sw[q], k), held = () => ev(() => window.__flight.hand());
    const frames = async (n = 3) => { const f0 = await ev(() => window.__drawn || 0); await pg.waitForFunction((f) => (window.__drawn || 0) >= f, f0 + n, { timeout: 30000 }); };
    const open = () => ev(() => { const s = window.__flight.state(); return !!(s.card || s.sheet); });
    const spot = (id, role, v, copy) => ev((a) => window.__flight.spot(...a), [id, role, v, copy || 0]);
    const shot = (n) => pg.screenshot({ path: path.join(SHOTS, `drag-${tag}-${n}.png`) });
    // a real press at p, moved by d in steps, one a frame: the mouse, or fingers (several at once: [{ p, d }])
    const fingers = async (type, list) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: list.map((q, id) => ({ x: q[0], y: q[1], id })) });
    async function drag(list, { steps = 3, hold = null, end = 'touchEnd' } = {}) {
      const at = (i) => list.map(({ p, d, via }) => (via ? via(i / steps) : [p.x + (d[0] * i) / steps, p.y + (d[1] * i) / steps]));
      if (sz.touch) await fingers('touchStart', at(0)); else { await pg.mouse.move(...at(0)[0]); await frames(2); await pg.mouse.down(); }
      for (let i = 1; i <= steps; i++) { if (sz.touch) await fingers('touchMove', at(i)); else await pg.mouse.move(...at(i)[0]); await frames(1); }
      await frames(2);
      const r = hold ? await hold() : null;
      if (sz.touch) await fingers(end, []); else await pg.mouse.up();
      await frames(2);
      return r;
    }
    try {
      await pg.goto(U + SOLO);
      await pg.waitForFunction('window.__ck && window.__flight', null, { timeout: 90000 });
      await ev(() => { const f = () => { window.__drawn = (window.__drawn || 0) + 1; requestAnimationFrame(f); }; f(); });
      const view = sz.touch ? 'fly' : 'explore';
      await go(pg, { view, start: 'ramp_run' });
      await ev(() => { window.__flight.sys.set('ctl.park', 'SET'); });
      // one control: seen from `from` (a preset, 'zoom' = the camera's own zoom to it; else the control's own view, the half of it that shows it), taken at a point of its drawn part, dragged by d
      async function one(name, id, key, from, role, v, d, judge, spring) {
        await ev(([f, i]) => { const F = window.__flight; if (f === 'zoom') return void F.focus([i]); const c = F.controls.controls.find((q) => q.id === i), v = F.views().find((q) => q.name === (f || c.camera) && (!q.ids || q.ids.includes(i))) || { name: f || c.camera }; F.camera(v.name, v.part); }, [from, id]); await frames(4);
        const p = await spot(id, role, v), a = await sw(key);
        ok(p.on === id && p.free, `${tag} ${name}: its drawn part is there to take (${from || 'its own view'}: a press at ${Math.round(p.x)},${Math.round(p.y)} is on ${p.on}, ${p.free ? 'free' : 'covered by the page'})`);
        const cur = sz.touch ? null : (await pg.mouse.move(p.x, p.y), await frames(3), await ev(([x, y]) => getComputedStyle(document.elementFromPoint(x, y)).cursor, [p.x, p.y]));
        if (cur) ok(cur === 'grab', `${tag} ${name}: the mouse over it shows «${cur}»`);
        const mid = await drag([{ p, d }], { hold: async () => ({ v: await sw(key), q: await spot(id, role, v), h: await held() }) });
        await pg.waitForTimeout(spring ? 900 : 60); await frames(2);
        const z = await sw(key), m = [mid.q.x - p.x, mid.q.y - p.y], len = Math.hypot(...d), way = (m[0] * d[0] + m[1] * d[1]) / len;
        ok(mid.h.join() === id && judge(mid.v, a), `${tag} ${name} dragged ${d.map(Math.round)} px: ${key} ${JSON.stringify(r2(a))} → ${JSON.stringify(r2(mid.v))}, held ${mid.h}`);
        ok(way > 1.5, `${tag} ${name}: the drawn part went ${m.map(r2)} px, with the hand`);
        ok(spring ? JSON.stringify(z) === JSON.stringify(a) : JSON.stringify(z) === JSON.stringify(mid.v), `${tag} ${name} let go: ${spring ? 'back at rest' : 'it stays'} (${JSON.stringify(r2(z))})`);
        ok(!(await open()), `${tag} ${name}: a drag opens no card and no sheet`);
      }
      const s = sz.touch ? 0.7 : 1;
      await one('the wheel, pulled and turned', 'yoke', 'ctl.yoke', 'yoke', 'yoke', [0, 0, 0.01], [40 * s, 60 * s], (v, a) => v[0] > a[0] + 0.15 && v[1] > a[1] + 0.1, true);
      if (sz.w === 1280) await shot('wheel');
      await one('the throttle, pushed in', 'throttle', 'eng.throttle', '', 'pullRound', [0, 0, 0.9], [0, -70 * s], (v, a) => v > a + 0.2);
      await one('the mixture, pulled out', 'mixture', 'eng.mixture', '', 'pullRound', [0, 0, 0.9], [0, 80 * s], (v, a) => v < a - 0.2);
      await ev(() => { window.__flight.set('mixture', 1); });
      await one('the flap lever, down', 'flaps', 'ctl.flaps_cmd', '', 'flapHandle', [0, 0, 0.4], [0, 110 * s], (v, a) => [10, 20, 30].includes(v) && v > a);
      await one('the trim wheel, its near side down', 'trim', 'ctl.trim', '', 'trim', [0, 0, 0.5], [0, 60 * s], (v, a) => v > a + 0.01);
            await one('the right pedal, pushed', 'pedals', 'ctl.pedals', 'zoom', 'pedR', [0, 0.035, 0.005], [0, -60 * s], (v, a) => v[0] > a[0] + 0.2 && v[1] === 0 && v[2] === 0, true);
      {
        let i = 1, p = await spot('pedals', 'pedL', [0, 0.11, 0.005]); if (!p.free) { i = 2; p = await spot('pedals', 'pedR', [0, 0.11, 0.005]); }   // the one the touch pads leave free
        const mid = await drag([{ p, d: [0, -60 * s] }], { hold: () => sw('ctl.pedals') });
        await pg.waitForFunction((k) => window.__flight.sys.sw['ctl.pedals'][k] === 0, i, { timeout: 8000 }).catch(() => {}); const z = await sw('ctl.pedals');
        ok(p.on === 'pedals' && p.free && mid[i] > 0.2 && mid[3 - i] === 0 && mid[0] === 0 && z[i] === 0, `${tag} the ${i === 1 ? 'left' : 'right'} pedal's upper edge (${Math.round(p.x)},${Math.round(p.y)}, on ${p.on}, ${p.free}): its toe brake ${JSON.stringify(r2(mid))}, let go ${JSON.stringify(r2(z))}`);
      }
      // ---- a knob: up and down, and round
      {
        await ev(() => { window.__flight.focus(['hdg']); }); await frames(4);
        const p = await spot('hdg', 'knob', [0, 0, 1]), n0 = await sw('ap.hdg_bug');
        const up = await drag([{ p, d: [0, -38] }], { hold: () => sw('ap.hdg_bug') });
        const c = [p.x, p.y], R = 34;
        const n1 = await sw('ap.hdg_bug'), rnd = await drag([{ p, via: (t) => (t === 0 ? c : [c[0] + R * Math.cos((t - 0.1) * 7), c[1] + R * Math.sin((t - 0.1) * 7)]) }], { steps: 24, hold: () => sw('ap.hdg_bug') });
        ok(up === n0 + 3, `${tag} the heading knob dragged 38 px up: ${up - n0} clicks`);
        ok(rnd - n1 >= 16 && rnd - n1 <= 26 && !(await open()), `${tag} and round it clockwise, a little over a turn: ${rnd - n1} clicks`);
      }
      // ---- a short tap still does what it did
      {
        await ev(() => { const F = window.__flight, v = F.views().find((q) => q.name === F.controls.controls.find((c) => c.id === 'throttle').camera && (!q.ids || q.ids.includes('throttle'))); F.camera(v.name, v.part); }); await frames(4);
        const p = await spot('throttle', 'pullRound', [0, 0, 0.9]), a = await sw('eng.throttle');
        if (sz.touch) await pg.touchscreen.tap(p.x, p.y); else await pg.mouse.click(p.x, p.y);
        await frames(3);
        const st = await ev(() => { const q = window.__flight.state(); return { card: q.card, sheet: q.sheet }; });
        ok((st.card === 'throttle' || st.sheet) && (await sw('eng.throttle')) === a, `${tag} a tap on the throttle opens its card (${JSON.stringify(st)}) and moves nothing`);
        await shot('tap');
        for (let i = 0; i < 3; i++) await ev(() => { for (const e of document.querySelectorAll('.fl-dock [data-close], .fl-sheet [data-close]')) if (e.offsetParent) e.click(); });
      }
      // ---- the empty scene turns the head
      {
        await ev(() => { window.__flight.camera('eye'); }); await frames(4);
        const e = await ev(() => { const r = document.querySelector('.fl-stage').getBoundingClientRect(); for (let fy = 0.2; fy < 0.9; fy += 0.04) for (let fx = 0.3; fx < 0.75; fx += 0.03) { const x = r.left + r.width * fx, y = r.top + r.height * fy; const el = document.elementFromPoint(x, y); if (el && el.matches('.fl-canvas')) return { x, y }; } return null; });
        const look = () => ev(() => JSON.stringify(window.__flight.rig.pose().look)), l0 = await look(), y0 = JSON.stringify(await sw('ctl.yoke'));
        const h = e && await drag([{ p: e, d: [50, 15] }], { hold: held });
        ok(e && h.length === 0 && (await look()) !== l0 && JSON.stringify(await sw('ctl.yoke')) === y0, `${tag} a drag on the empty scene turns the head ${l0} → ${await look()}, no control moved`);
      }
      // ---- two fingers, and a finger the system takes away
      if (sz.touch) {
        await ev(() => { window.__flight.camera('yoke'); }); await frames(4);
        const w = await spot('yoke', 'yoke', [0, 0, 0.01]), c = await spot('pedals', 'pedR', [0, 0.05, 0.005]);
        const t = await ev(() => { const F = window.__flight; for (const id of ['throttle', 'mixture', 'flaps', 'trim']) { const q = F.spot(id, { throttle: 'pullRound', mixture: 'pullRound', flaps: 'flapHandle', trim: 'trim' }[id], id === 'trim' ? [0, 0, 0.5] : [0, 0, 0.5]); if (q.on === id && q.free) return { id, ...q }; } return null; });
        const other = t || (c.on === 'pedals' && c.free ? { id: 'pedals', ...c } : null);
        ok(other, `${tag} a second control in sight beside the wheel: ${other && other.id}`);
        if (other) {
          const h = await drag([{ p: w, d: [0, 50] }, { p: other, d: [0, other.id === 'throttle' || other.id === 'pedals' ? -50 : 50] }], { hold: async () => ({ h: await held(), y: await sw('ctl.yoke') }) });
          ok(h.h.length === 2 && h.h.includes('yoke') && h.h.includes(other.id) && h.y[0] > 0.1, `${tag} two fingers hold ${h.h.join(' and ')} at once, pitch ${r2(h.y[0])}`);
        }
        await pg.waitForTimeout(900);
        // one finger holds the microphone key, the other takes the wheel and lets it go: the key stays down until its own finger lifts
        await ev(() => window.__flight.focus(['ptt_left'])); await frames(6);
        const mic = await ev(() => { window.__flight.hits(); const e = document.querySelector('.fl-hit[data-ids="ptt_left"]'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, v: null }; });
        const g = mic && await ev((m) => { const F = window.__flight; for (let x = -0.18; x <= 0.18; x += 0.01) for (let y = -0.1; y <= 0.12; y += 0.01) { const q = F.spot('yoke', 'yoke', [x, y, 0.01]); if (q.on === 'yoke' && q.free && q.y < innerHeight - 60 && Math.hypot(q.x - m.x, q.y - m.y) > 60) return q; } return { on: null }; }, mic);
        ok(mic && g.on === 'yoke' && g.free, `${tag} the microphone key has a button of its own when it is enlarged, and the wheel is there to take beside it: ${mic && g.on}`);
        if (mic) {
          const down = () => ev(() => window.__flight.sys.held('ptt_left')), pt = (q, id) => ({ x: q.x, y: q.y, id });
          const raw = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l });
          const seen = [];
          await raw('touchStart', [pt(mic, 0)]); await frames(2); seen.push(await down());
          await raw('touchStart', [pt(mic, 0), pt(g, 1)]); await frames(2); seen.push(await down());
          for (const k of [20, 45]) { await raw('touchMove', [pt(mic, 0), pt({ x: g.x, y: g.y + k }, 1)]); await frames(2); } seen.push(await down()); const y = await sw('ctl.yoke');
          await raw('touchEnd', [pt({ x: g.x, y: g.y + 45 }, 1)]); await frames(2); seen.push(await down()); const hw = await held();   // the second finger lifts: an end lifts the fingers it names, and a move without one lifts nothing
          await raw('touchEnd', []); await frames(2); seen.push(await down());
          ok(JSON.stringify(seen) === '[true,true,true,true,false]' && y[0] > 0.05 && !hw.length, `${tag} the microphone key stays down while another finger pulls the wheel and lets it go: ${seen.join(', ')}, pitch ${r2(y[0])}, still held ${hw.join(', ') || 'nothing'}`);
        }
        await ev(() => { window.__flight.camera('yoke'); }); await frames(4); await pg.waitForTimeout(900);
        const a = await sw('ctl.yoke'), h2 = await drag([{ p: w, d: [40, 0] }], { hold: () => sw('ctl.yoke'), end: 'touchCancel' }); await pg.waitForTimeout(900);
        ok(h2[1] > a[1] + 0.1 && JSON.stringify(await sw('ctl.yoke')) === JSON.stringify(a), `${tag} a cancelled finger lets the wheel go: roll ${r2(h2[1])} → ${r2((await sw('ctl.yoke'))[1])}`);
        // a crash with the wheel in the hand, let go behind the crash card: «أعد» starts with the wheel where that start has it (trimmed: next to the middle) from its first frame
        await go(pg, { view: 'fly', start: 'final' }); await ev(() => { window.__flight.camera('yoke'); }); await frames(4);
        const w3 = await spot('yoke', 'yoke', [0, 0, 0.01]);
        const pull = await drag([{ p: w3, d: [0, 60] }], { hold: async () => {
          const y = (await sw('ctl.yoke'))[0];
          await ev(() => { window.__sim.setState({ agl_ft: 30, roll: 80, kias: 90 }); });
          await pg.waitForFunction('window.__flight.state().fly.crash', null, { timeout: 60000 }); return y; } });
        await ev(() => { window.__yk = []; const f = () => { window.__yk.push(window.__flight.sys.sw['ctl.yoke'].slice()); if (window.__yk.length < 400) requestAnimationFrame(f); }; document.querySelector('.fl-crash [data-again]').addEventListener('click', () => { window.__yk.length = 0; requestAnimationFrame(f); }, { once: true }); });
        await pg.tap('.fl-crash [data-again]'); await frames(6);
        const yk = await ev(() => window.__yk.slice(0, 200)), worst = Math.max(...yk.map((q) => Math.hypot(...q)));
        ok(pull > 0.1 && yk.length > 3 && worst < 0.05 && !(await ev(() => window.__flight.state().fly.crash)), `${tag} «أعد» after a crash with the wheel pulled ${r2(pull)}: the new flight starts with the wheel at rest (${yk.length} frames, never more than ${Math.round(worst * 1000) / 1000} off the middle)`);
      }
    } catch (e) { ok(false, `${tag} stopped: ${String(e.stack || e).slice(0, 600)}`); await shot('stopped').catch(() => {}); }
    ok(!errs.length, `${tag} no console error ${errs.slice(0, 3).join(' | ')}`);
    ok(!far.length, `${tag} no request to another host ${far.slice(0, 3).join(' ')}`);
    await ctx.close();
  }
  await b.close(); srv.close();
  for (const m of oks) console.log('ok   ' + m);
  for (const m of fails) console.log('FAIL ' + m);
  console.log(`${oks.length} ok, ${fails.length} failed`);
  process.exit(fails.length ? 1 : 0);
})();
