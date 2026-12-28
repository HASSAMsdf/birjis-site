// The touch controls and the pilot's camera of the flight view on /c172/flight/ in Chromium (SwiftShader), docs/cockpit-unify-contract.md
// §6: a subscriber (stubbed /api/auth/me) in the view «طيران», on a phone upright (390x640) and on its side (844x390), a tablet
// (1180x700) and a desktop (1440x800), in the air (#fly-cruise) and lined up on the runway (#fly-lineup, the brakes shown):
//   - the camera: the horizon and the ground ahead of it show between the page's bar and the glareshield, the PFD is whole, and the
//     MFD too on a stage lying down; the shot itself has the sky there and the PFD's blue and brown (not only the numbers)
//   - no control of the overlay covers the PFD, the MFD, the windshield (the glareshield's line, projected here with the camera's own
//     numbers), another control or a button of the bar; every target is at least 44 px; right hand and left hand
//   - the controls move the aircraft's systems: the yoke pad (relative drag, springs back, the hold lock), the throttle strip, the
//     flap and trim buttons, the trim strip, the rudder strip, the brakes, the sheet with the mixture and the parking brake; on the
//     phones with real touches, two thumbs at once
//   - a second finger's tap while the first holds the yoke or the throttle: the flaps, the lock, the sheet, the bar's pause (panel1)
//   - a new start and «أعد» begin with the lock off and the wheel at rest, and «استكشاف» centres a wheel still held (panel3, panel9)
//   - at the sizes the page has inside the app (STAGES: the app's own bars taken off), the page's bar is one row in every view; the
//     mixture's sheet and a mission's words keep off the runway, the displays and the brakes (panel6, panel7, panel10); the drawer open
//     on a phone puts the controls away, holding nothing, and its close brings them back (panel2)
//   - the one button of the bar (or setShown) hides all of them and shows them again, and the choice is kept
//   - a drag on the free windshield turns the head, and the eye's view comes back to its frame
//   - a lesson's things (spot.js): outlined under the line and clear of it, the arrows step through the views, a tap outside clears.
//     Skipped, and said so, on a page that has no way to ask for them (window.__ck.show or window.__spot)
//   - no console error, no page error
// Not here: how fast it draws (SwiftShader), the other cameras (flight_free_test.js), every stage size (tests/sim/flyframe.test.mjs).
// Stubs: /api/auth/me, /api/progress, /api/cockpit/1 (no paid words).
// usage: node tests/flight_overlay_test.js  (after the build; FLIGHT_SITE=<dir> tests another site folder, FLIGHT_SHOTS=<dir> keeps the
// shots, OVERLAY_ONLY=390x640,1440x800 some frames, OVERLAY_ONLY=app the sizes inside the app; one browser test at a time)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }

const ROOT = path.dirname(__dirname), SITE = path.resolve(process.env.FLIGHT_SITE || path.join(ROOT, 'dist/site'));
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
const FRAMES = [[390, 640, true], [844, 390, true], [1180, 700, true], [1440, 800, false]];   // w, h, a touch screen
// the page's frame inside the app, whose bars take 139 px of an upright phone: 360x640, 375x553, 390x664, 390x844, then those that keep
// their whole height (a phone on its side, a tablet, a desktop)
const STAGES = [[360, 501], [375, 414], [390, 525], [390, 705], [667, 375], [844, 390], [1180, 700], [1440, 800]];
const ONLY = process.env.OVERLAY_ONLY ? process.env.OVERLAY_ONLY.split(',') : null;
const TARGETS_AIR = ['yoke', 'lock', 'more', 'rudder', 'throttle', 'flapsUp', 'flapsDn', 'trimDn', 'trim', 'trimUp'], BRAKES = ['brakeL', 'brakes', 'brakeR'];
const oks = [], fails = [], skipped = [];
const ok = (c, m) => { (c ? oks : fails).push(m); if (!c) console.log('  FAIL ' + m); };
const r1 = (x) => Math.round(x * 10) / 10;
const cut = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const J = (o) => JSON.stringify(o);

// ---- in the page: what the overlay covers, against the cockpit as the camera shows it
const measure = () => {
  const F = window.__flight, S = document.querySelector('.fl-stage'), R0 = S.getBoundingClientRect(), W = S.clientWidth, H = S.clientHeight;
  const rel = (e) => { const r = e.getBoundingClientRect(); return { x: r.left - R0.left, y: r.top - R0.top, w: r.width, h: r.height }; };
  // the camera's own numbers (rig.pose()), put through a camera's formula written here again: x and y px of a cockpit point
  const c = F.rig.pose(), f = H / 2 / Math.tan((c.fov * Math.PI) / 360), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
  const px = (p) => {
    const d = [p[0] - c.pos[0], p[1] - c.pos[1], p[2] - c.pos[2]], x = cy * d[0] - sy * d[2], z1 = sy * d[0] + cy * d[2], y = cp * d[1] + sp * z1, z = -sp * d[1] + cp * z1;
    return z < 0 ? [W / 2 + (c.shift || 0) + (f * x) / -z, H / 2 - (f * y) / -z] : null;
  };
  const L = F.cockpit.layout, cab = L.cabin, box = (ps) => { const q = ps.map(px).filter(Boolean), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
  const face = (id) => box(L.corners(L.byId.get(id)).slice(0, 4));
  // the windshield's lower edge across the stage; its lowest point: what is under it is the panel
  const edge = []; for (let i = 0; i <= 40; i++) { const p = px([-cab.halfW + (cab.halfW * i) / 20, cab.wsBase[1], cab.wsBase[0]]); if (p && p[0] >= 0 && p[0] <= W) edge.push(p[1]); }
  const bar = document.querySelector('.fl-bar'), b0 = bar && bar.getClientRects().length ? rel(bar) : null;
  const shown = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const own = Object.fromEntries(F.rects().filter((r) => (r.id === 'pfd' || r.id === 'mfd') && r.visible !== false).map((r) => [r.id, r]));   // three.js's own camera
  return {
    W, H, view: (document.querySelector('.fl-app') || {}).dataset ? document.querySelector('.fl-app').dataset.view : '', preset: F.rig.preset, moving: F.rig.moving,
    pfd: face('pfd'), mfd: face('mfd'), own, glare: Math.max(...edge), horizon: px([c.pos[0], c.pos[1], c.pos[2] - 1e6])[1],
    barFoot: b0 ? Math.max(0, Math.min(H, b0.y + b0.h)) : 0,
    boxes: [...document.querySelectorAll('.fl-ctl [data-box]')].filter(shown).map((e) => ({ k: e.dataset.box, tag: e.tagName, ...rel(e), hit: (() => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && e.contains(t); })() })),
    bar: bar ? [...bar.querySelectorAll('button')].filter(shown).map(rel) : [], ground: F.flight.controls.state().onGround, hand: F.flight.controls.el.dataset.hand,
    shownFlag: F.flight.controls.shown,
  };
};

(async () => {
  if (!fs.existsSync(path.join(SITE, 'c172/flight/index.html'))) { console.error(`flight_overlay_test: no c172/flight/ in ${SITE} (build first)`); process.exit(1); }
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

  async function open(w, h, touch, start) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const pg = await ctx.newPage(); pg._errs = [];
    pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    await pg.route('**/api/auth/me', (r) => r.fulfill({ json: PAID_ME }));
    await pg.route('**/api/progress', (r) => r.fulfill({ json: { lessons: {}, parts: [], badges: [], days: [] } }));
    await pg.route('**/api/cockpit/1', (r) => r.fulfill({ json: { modes: null, facts: {} } }));
    await pg.goto(`${U}/c172/flight/?solo=1#fly-${start}`);   // solo: the page alone, not sent on to the app
    await pg.waitForFunction(() => window.__flight && window.__flight.ready && window.__flight.flight && window.__flight.flight.controls, null, { timeout: 120000 });
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForFunction(() => !window.__flight.rig.moving && document.querySelector('.fl-ctl [data-box="yoke"]').getClientRects().length, null, { timeout: 60000 });
    await frames(pg, 4);
    return pg;
  }
  const frames = (pg, n) => pg.evaluate((k) => new Promise((r) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n);
  const sw = (pg, id) => pg.evaluate((k) => { const s = window.__flight.sys, c = s.controls.find((x) => x.id === k); return JSON.parse(JSON.stringify(s.sw[c.state_key])); }, id);

  // ---- the frame: the camera and where the controls lie
  async function judge(pg, n, ground) {
    const m = await pg.evaluate(measure), land = m.W > m.H, names = m.boxes.map((x) => x.k);
    ok(m.view === 'fly' && m.preset === 'eye', `${n}: the view is «طيران», from the eye (${m.view}, ${m.preset})`);
    // the numbers used here are the drawn camera's: three.js puts the PFD where the formula above puts it
    const o = m.own.pfd; ok(!!o && Math.abs(o.x + o.w / 2 - m.pfd.x - m.pfd.w / 2) < 3 && Math.abs(o.y + o.h / 2 - m.pfd.y - m.pfd.h / 2) < 3, `${n}: the PFD's place is the drawn camera's ${J([o && r1(o.x), r1(m.pfd.x)])}`);
    ok(m.horizon > m.barFoot + 10 && m.glare - m.horizon >= 40, `${n}: the horizon (${r1(m.horizon)}) is under the bar (${r1(m.barFoot)}), and ${r1(m.glare - m.horizon)} px of ground lie ahead over the glareshield (${r1(m.glare)})`);
    const whole = (d) => d.x >= -0.5 && d.x + d.w <= m.W + 0.5 && d.y >= m.barFoot && d.y + d.h <= m.H + 0.5;
    ok(whole(m.pfd), `${n}: the PFD is whole, ${r1(m.pfd.w)} px wide`);
    if (land) ok(whole(m.mfd), `${n}: the MFD is whole, ${r1(m.mfd.w)} px wide`);
    const want = ground ? [...TARGETS_AIR, ...BRAKES] : TARGETS_AIR;
    ok(want.every((k) => names.includes(k)) && (ground || !names.some((k) => BRAKES.includes(k))), `${n}: the controls ${ground ? 'with' : 'without'} the brakes (${names.join(' ')})`);
    const bad = [];
    for (const x of m.boxes) {
      if (cut(x, m.pfd) > 0) bad.push(`${x.k} on the PFD`);
      if (cut(x, m.mfd) > 0) bad.push(`${x.k} on the MFD`);
      if (x.y < m.glare - 0.5) bad.push(`${x.k} on the windshield (${r1(x.y)})`);
      if (x.x < -0.5 || x.y < 0 || x.x + x.w > m.W + 0.5 || x.y + x.h > m.H + 0.5) bad.push(`${x.k} off the stage`);
      if (x.k !== 'flaps' && (x.w < 43.9 || x.h < 43.9)) bad.push(`${x.k} is ${r1(x.w)}x${r1(x.h)}`);
      if (x.k !== 'flaps' && !x.hit) bad.push(`${x.k} is under something`);
      for (const y of m.boxes) if (y.k > x.k && cut(x, y) > 1) bad.push(`${x.k} over ${y.k}`);
      for (const y of m.bar) if (cut(x, y) > 1) bad.push(`${x.k} over a button of the bar`);
    }
    ok(!bad.length, `${n}: nothing covers a display, the windshield or another control; targets of 44 px ${bad.join('; ')}`);
    const y = m.boxes.find((x) => x.k === 'yoke'), t = m.boxes.find((x) => x.k === 'throttle'), right = (x) => x.x + x.w / 2 > m.W / 2;
    ok(right(y) === (m.hand !== 'left') && right(t) === (m.hand === 'left'), `${n}: the pad under the ${m.hand} thumb, the throttle under the other`);
    return m;
  }
  // the shot has what the numbers promise: light and blue over the horizon, the PFD's blue over its brown
  async function seen(pg, n, m) {
    const png = await pg.screenshot({ path: path.join(SHOTS, `overlay-${n.replace(/\W+/g, '-')}.png`) });
    const off = await pg.evaluate(() => { const r = document.querySelector('.fl-stage').getBoundingClientRect(); return [r.left, r.top]; });
    const at = (x, y, w, h) => [off[0] + x, off[1] + y, w, h].map(Math.round);
    const [up, down, ...skies] = await pg.evaluate(async ({ src, zones }) => {
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      return zones.map(([x, y, w, h]) => { const d = g.getImageData(x, y, Math.max(1, w), Math.max(1, h)).data; let r = 0, gg = 0, bb = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; bb += d[i + 2]; } const k = d.length / 4; return [r / k, gg / k, bb / k].map(Math.round); });
    }, { src: 'data:image/png;base64,' + png.toString('base64'), zones: [
      at(m.pfd.x + m.pfd.w * 0.27, m.pfd.y + m.pfd.h * 0.2, m.pfd.w * 0.06, m.pfd.h * 0.1), at(m.pfd.x + m.pfd.w * 0.27, m.pfd.y + m.pfd.h * 0.6, m.pfd.w * 0.06, m.pfd.h * 0.1),
      ...[0.2, 0.35, 0.65, 0.8].map((x) => at(m.W * x, m.barFoot + (m.horizon - m.barFoot) * 0.3, m.W * 0.04, (m.horizon - m.barFoot) * 0.4))] });   // beside the page's chip in the middle
    const sky = skies.reduce((a, c) => (c[2] > a[2] ? c : a));
    ok(sky[2] > 120 && sky[2] >= sky[0], `${n}: the sky shows over the horizon ${J(sky)}`);
    ok(up[2] > up[0] + 40 && down[0] > down[2] + 30, `${n}: the PFD shows its sky and its ground ${J([up, down])}`);
  }

  // ---- fingers: real touches over the devtools protocol on a touch screen, else the mouse
  async function hand(pg, touch) {
    if (!touch) return {
      drag: async (from, d, hold) => { await pg.mouse.move(...from); await pg.mouse.down(); for (let i = 1; i <= 5; i++) await pg.mouse.move(from[0] + (d[0] * i) / 5, from[1] + (d[1] * i) / 5); await frames(pg, 3); const v = hold ? await hold() : null; await pg.mouse.up(); return v; },
      tap: (p) => pg.mouse.click(...p),
    };
    const cdp = await pg.context().newCDPSession(pg), send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, id) => ({ x: p[0], y: p[1], id })) });
    const drags = async (list, hold) => {   // [[from, d], ...] at once
      await send('touchStart', list.map(([f]) => f));
      for (let i = 1; i <= 5; i++) await send('touchMove', list.map(([f, d]) => [f[0] + (d[0] * i) / 5, f[1] + (d[1] * i) / 5]));
      await frames(pg, 3); const v = hold ? await hold() : null;
      await send('touchEnd', []); return v;
    };
    // the first finger down and dragged, the second taps and is lifted first; look() with the first still down
    const second = async (from, d, tapAt, look) => {
      const a = { x: from[0], y: from[1], id: 0 }, a2 = { x: from[0] + d[0], y: from[1] + d[1], id: 0 }, t = { x: tapAt[0], y: tapAt[1], id: 1 }, raw = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      await raw('touchStart', [a]); await raw('touchMove', [a2]); await frames(pg, 2);
      await raw('touchStart', [a2, t]); await raw('touchEnd', [t]); await frames(pg, 3);
      const v = look ? await look() : null; await raw('touchEnd', []); await frames(pg, 2); return v;
    };
    return { second, drag: (from, d, hold) => drags([[from, d]], hold), drags, tap: async (p) => { await send('touchStart', [p]); await send('touchEnd', []); } };
  }
  const box = async (pg, k) => { const r = await pg.locator(`.fl-ctl [data-box="${k}"]`).boundingBox(); return { ...r, c: [r.x + r.width / 2, r.y + r.height / 2] }; };
  const near = (a, v, d = 0.03) => Math.abs(a - v) <= d;
  const settle = async (pg, id, i, v, d = 0.04) => { try { await pg.waitForFunction(([k, i, v, d]) => { const s = window.__flight.sys, c = s.controls.find((x) => x.id === k), x = s.sw[c.state_key]; return Math.abs((Array.isArray(x) ? x[i] : x) - v) <= d; }, [id, i, v, d], { timeout: 15000 }); return true; } catch { return false; } };

  async function flyIt(pg, n, touch) {   // in the air
    const H = await hand(pg, touch), y = await box(pg, 'yoke'), k = Math.min(y.width, y.height);
    const rest = await sw(pg, 'yoke');
    let v = await H.drag(y.c, [0.25 * k, 0.2 * k], () => sw(pg, 'yoke'));
    ok(v[0] > rest[0] + 0.15 && v[1] > rest[1] + 0.2, `${n}: the pad dragged down and right pulls and rolls right ${J(v)}`);
    ok(await settle(pg, 'yoke', 1, 0), `${n}: let go, the wheel springs back`);
    // the hold lock
    const lk = await box(pg, 'lock'); await H.tap(lk.c); await frames(pg, 2);
    ok((await pg.locator('.fl-ctl [data-box="lock"]').getAttribute('aria-pressed')) === 'true', `${n}: the hold lock is on`);
    await H.drag(y.c, [-0.12 * k, 0]); await frames(pg, 8); v = await sw(pg, 'yoke');
    ok(v[1] < -0.1, `${n}: with the lock the wheel stays where it was left ${J(v)}`);
    await H.tap(lk.c); ok(await settle(pg, 'yoke', 1, 0), `${n}: the lock off, it springs back`);
    // the throttle: a relative drag
    const t = await box(pg, 'throttle'), t0 = await sw(pg, 'throttle');
    await H.drag(t.c, [0, 0.3 * t.height]); const t1 = await sw(pg, 'throttle'); ok(near(t1, t0 - 0.3, 0.05) || (t0 < 0.3 && t1 < 0.02), `${n}: the throttle strip dragged down by 30 % of it (${r1(t0 * 100)} → ${r1(t1 * 100)} %)`);
    await H.drag(t.c, [0, -0.3 * t.height]); const t2 = await sw(pg, 'throttle'); ok(t2 > t1 + 0.2, `${n}: and back up (${r1(t2 * 100)} %)`);
    if (H.drags) {   // two thumbs
      const u0 = await sw(pg, 'throttle');
      const both = await H.drags([[y.c, [-0.2 * k, 0]], [t.c, [0, 0.2 * t.height]]], async () => [await sw(pg, 'yoke'), await sw(pg, 'throttle')]);
      ok(both[0][1] < -0.2 && both[1] < u0 - 0.1, `${n}: two thumbs at once: the wheel left and the throttle back ${J(both)}`);
      await H.drag(t.c, [0, -0.2 * t.height]); await settle(pg, 'yoke', 1, 0);
    }
    // flaps, trim, rudder
    const fl0 = await sw(pg, 'flaps'), dn = await box(pg, 'flapsDn'), up = await box(pg, 'flapsUp');
    await H.tap(dn.c); await frames(pg, 2); const fl1 = await sw(pg, 'flaps'); await H.tap(up.c); await frames(pg, 2); const fl2 = await sw(pg, 'flaps');
    ok(Number(fl1) > Number(fl0) && fl2 === fl0, `${n}: the flap buttons go one position down and up (${fl0} ${fl1} ${fl2})`);
    const tr0 = await sw(pg, 'trim'); await H.tap((await box(pg, 'trimUp')).c); await frames(pg, 2); const tr1 = await sw(pg, 'trim'); await H.tap((await box(pg, 'trimDn')).c); await frames(pg, 2); const tr2 = await sw(pg, 'trim');
    ok(tr1 > tr0 && tr2 < tr1, `${n}: the trim buttons step nose up and nose down (${[tr0, tr1, tr2].map((x) => x.toFixed(3)).join(' ')})`);
    const ts = await box(pg, 'trim'); await H.drag(ts.c, [0, 0.3 * ts.height]); const tr3 = await sw(pg, 'trim'); await H.drag(ts.c, [0, -0.3 * ts.height]);
    ok(tr3 > tr2 + 0.1, `${n}: the trim strip dragged down trims nose up (${tr3.toFixed(3)})`);
    const ru = await box(pg, 'rudder'); v = await H.drag(ru.c, [0.2 * ru.width, 0], () => sw(pg, 'pedals'));
    ok(v[0] > 0.2, `${n}: the rudder strip dragged right pushes the right pedal ${J(v)}`);
    ok(await settle(pg, 'pedals', 0, 0, 0.15), `${n}: let go, the pedals come back`);
    // the sheet
    await H.tap((await box(pg, 'more')).c); await pg.waitForSelector('.fl-ctl-sheet', { timeout: 10000 });
    const m0 = await sw(pg, 'mixture'); await pg.locator('.fl-ctl-sheet [data-mix="-1"]').click(); await frames(pg, 2); const m1 = await sw(pg, 'mixture'); await pg.locator('.fl-ctl-sheet [data-mix="1"]').click(); await frames(pg, 2);
    ok(m1 < m0 && (await sw(pg, 'mixture')) > m1, `${n}: the sheet leans and enriches the mixture (${m0} ${m1})`);
    ok(await pg.locator('.fl-ctl-sheet [data-park]').isVisible(), `${n}: the parking brake is in the sheet`);
    await pg.locator('.fl-ctl-sheet [data-close]').click(); ok((await pg.locator('.fl-ctl-sheet').count()) === 0, `${n}: the sheet closes`);
  }

  // ---- a second finger, while the first holds a control: no browser makes a click of it
  async function twoFingers(pg, n) {
    const H = await hand(pg, true), y = await box(pg, 'yoke'), t = await box(pg, 'throttle'), at = async (k) => (await box(pg, k)).c, fl = () => sw(pg, 'flaps');
    const lock = () => pg.locator('.fl-ctl [data-box="lock"]').getAttribute('aria-pressed'), paused = () => pg.evaluate(() => window.__ck.state().paused), sheet = () => pg.locator('.fl-ctl-sheet').count();
    const f0 = await fl(), dn = await H.second(y.c, [-20, 0], await at('flapsDn'), async () => [await fl(), (await sw(pg, 'yoke'))[1]]), up = await H.second(y.c, [-20, 0], await at('flapsUp'), fl);
    ok(dn[0] === 10 && dn[1] < -0.1 && f0 === 0 && up === 0, `${n}: with the yoke held a second finger lowers the flaps one position and raises them (${f0} ${dn[0]} ${up}; the wheel ${r1(dn[1])})`);
    const on = await H.second(t.c, [0, 0], await at('lock'), lock), off = await H.second(t.c, [0, 0], await at('lock'), lock);
    ok(on === 'true' && off === 'false', `${n}: with the throttle held it puts the lock on and off (${on} ${off})`);
    const p = await pg.locator('.fl-bar [data-pause]').boundingBox(), pc = [p.x + p.width / 2, p.y + p.height / 2], p1 = await H.second(y.c, [10, 0], pc, paused), p2 = await H.second(y.c, [10, 0], pc, paused);
    ok(p1 === true && p2 === false, `${n}: and the bar's pause and go on (${p1} ${p2})`);
    const s1 = await H.second(y.c, [10, 0], await at('more'), sheet), s2 = await H.second(y.c, [10, 0], await at('more'), sheet);
    ok(s1 === 1 && s2 === 0, `${n}: and opens the mixture's sheet and closes it (${s1} ${s2})`);
    // alone it still clicks once
    await H.tap(await at('flapsDn')); await frames(pg, 3); const one = await fl(); await H.tap(await at('flapsUp')); await frames(pg, 3);
    ok(one === 10 && (await fl()) === 0, `${n}: one finger alone clicks once (${one})`); await settle(pg, 'yoke', 1, 0);
  }

  // ---- a new start, another view: nothing held, nothing locked
  async function letGo(pg, n, touch) {
    const H = await hand(pg, touch), y = await box(pg, 'yoke'), locked = () => pg.locator('.fl-ctl [data-box="lock"]').getAttribute('aria-pressed'), knob = () => pg.evaluate(() => window.__flight.flight.controls.state().lock);
    const lean = async () => { await H.tap((await box(pg, 'lock')).c); await H.drag(y.c, [30, 30]); await frames(pg, 4); return sw(pg, 'yoke'); };
    for (const [how, go] of [['a new start', () => window.__ck.show({ view: 'fly', start: 'final' })], ['«أعد»', () => window.__flight.flight.again()]]) {
      const v = await lean();
      if (how === '«أعد»') { await pg.evaluate(() => window.__sim.setState({ agl_ft: 30, roll: 80, kias: 90 })); await pg.waitForFunction(() => window.__flight.flight.crash, null, { timeout: 60000 }); await frames(pg, 2); }
      await pg.evaluate(go); await pg.waitForFunction(() => window.__flight.ready && !window.__flight.rig.moving); await frames(pg, 4);
      const a = await sw(pg, 'yoke'), b = await H.drag(y.c, [2, 2], () => sw(pg, 'yoke'));
      ok(v[1] > 0.1 && (await locked()) === 'false' && !(await knob()) && Math.abs(b[0] - a[0]) < 0.06 && Math.abs(b[1] - a[1]) < 0.06, `${n}: ${how} begins with the lock off, and a touch of 2 px moves the wheel by that much (${J([v, a, b].map((x) => x.map(r1)))})`);
    }
    const rest = await sw(pg, 'yoke');
    const held = await H.drag(y.c, [30, 0], async () => { const v = await sw(pg, 'yoke'); await pg.evaluate(() => window.__ck.show({ view: 'explore' })); await frames(pg, 3); return v; }); await frames(pg, 3);
    const ex = await sw(pg, 'yoke');
    ok(held[1] > rest[1] + 0.1 && Math.abs(ex[1] - rest[1]) < 0.03, `${n}: «استكشاف» with the wheel held: it centres (${r1(held[1])} → ${ex[1].toFixed(3)})`);
  }

  // ---- the sizes inside the app: the bar, the mixture's sheet, a mission's words, the drawer
  async function inApp(touch) {
    const sizes = STAGES.filter(([w]) => (w < 1200) === touch), pg = await open(...sizes[0], touch, 'lineup');
    await pg.evaluate(() => document.documentElement.classList.add('emb'));
    const look = () => pg.evaluate(() => {
      const st = document.querySelector('.fl-stage').getBoundingClientRect(), f = window.__flight.rig.fly, seen = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 1;
      const r = (e) => { const b = e.getBoundingClientRect(); return { k: e.dataset.box || e.className.split(' ')[0], x: b.left - st.left, y: b.top - st.top, w: b.width, h: b.height, more: e.scrollHeight - e.clientHeight }; };
      return { W: st.width, H: st.height, tight: f.tight, glare: f.glare, pfd: f.pfd, mfd: f.mfd, tucked: window.__flight.flight.controls.tucked, bar: document.querySelector('.fl-bar').offsetHeight, rows: new Set([...document.querySelectorAll('.fl-bar button')].filter(seen).map((e) => { const b = e.getBoundingClientRect(); return Math.round(b.top + b.height / 2); })).size,
        ctl: [...document.querySelectorAll('.fl-ctl [data-box]')].filter(seen).map(r), sheet: [...document.querySelectorAll('.fl-dock .fl-ctl-sheet')].filter(seen).map(r)[0] || null, words: [...document.querySelectorAll('.fl-mstack > *')].filter(seen).map(r) };
    });
    const clear = (m, list) => list.flatMap((x) => [cut(x, m.pfd) > 1 && `${x.k} on the PFD`, cut(x, m.mfd) > 1 && `${x.k} on the MFD`, x.y < m.glare - 1 && `${x.k} on the windshield (${r1(x.y)})`, (x.x < -0.5 || x.x + x.w > m.W + 0.5 || x.y + x.h > m.H + 0.5) && `${x.k} off the stage`].filter(Boolean));
    const size = async (w, h) => { await pg.setViewportSize({ width: w, height: h }); await frames(pg, 4); await pg.waitForFunction(() => !window.__flight.rig.moving); await frames(pg, 3); };
    for (const [w, h] of sizes) {
      const n = `${w}x${h} in the app`; await size(w, h);
      let m = await look(); const bad = clear(m, m.ctl);
      for (const x of m.ctl) for (const y of m.ctl) if (y.k > x.k && cut(x, y) > 1) bad.push(`${x.k} over ${y.k}`);
      ok(m.ctl.length === TARGETS_AIR.length + 1 + BRAKES.length && !bad.length, `${n}: the controls (${m.ctl.length}) keep off the runway, the displays and each other ${bad.join('; ')}`);
      // the sheet with the parking brake: the brakes, the rudder and the yoke stay under the thumbs
      await pg.locator('.fl-ctl [data-box="more"]').click(); await frames(pg, 3); m = await look();
      const on = m.sheet ? [...clear(m, [m.sheet]), ...m.ctl.filter((x) => (m.tight ? ['yoke', 'rudder', ...BRAKES].includes(x.k) : true) && cut(x, m.sheet) > 1).map((x) => `the sheet on ${x.k}`)] : ['no sheet'];
      ok(!on.length && m.sheet.more <= 1, `${n}: the mixture's sheet ${m.sheet ? `${r1(m.sheet.w)}x${r1(m.sheet.h)}` : ''} keeps off the runway, the displays and the brakes, and shows whole ${on.join('; ')}`);
      if (n.startsWith('360x') || n.startsWith('844x')) await pg.screenshot({ path: path.join(SHOTS, `overlay-app-${w}x${h}-sheet.png`) });
      await pg.locator('.fl-ctl-sheet [data-close]').click();
      // the drawer, with the wheel locked away from the middle
      await pg.evaluate(() => { const c = window.__flight.flight.controls; for (const [id, v] of c.model.lock(true)) window.__flight.sys.set(id, v); c.model.pointer('yoke', 'start', { size: 100 }); for (const [id, v] of c.model.pointer('yoke', 'move', { dx: 30, dy: 0, size: 100 })) window.__flight.sys.set(id, v); });
      const v0 = await sw(pg, 'yoke'); await pg.locator('.fl-bar [data-panel]').click(); await size(w, h); m = await look();
      const phone = w < 800, b2 = clear(m, m.ctl); let v1 = null;
      if (phone) { await settle(pg, 'yoke', 1, 0); v1 = await sw(pg, 'yoke'); }
      ok(phone ? !m.ctl.length && m.tucked && v0[1] > 0.2 && Math.abs(v1[1]) < 0.05 : m.ctl.length && !b2.length, `${n}: the drawer open (stage ${m.W}x${m.H}): ${phone ? `the controls step aside and hold nothing (${J([v0, v1])})` : 'the controls stay, clear of the displays'} ${b2.join('; ')}`);
      if (n.startsWith('390x705')) await pg.screenshot({ path: path.join(SHOTS, `overlay-app-${w}x${h}-drawer.png`) });
      await pg.locator('.fl-bar [data-panel]').click(); await size(w, h); m = await look();
      ok(m.ctl.length === TARGETS_AIR.length + 1 + BRAKES.length && !m.tucked, `${n}: its close brings them back (${m.ctl.length})`);
      await pg.evaluate(() => window.__flight.flight.controls.reset());
      const rows = [m.rows]; for (const v of ['explore', 'check', 'fly']) { await pg.evaluate((x) => window.__ck.show({ view: x }), v); await frames(pg, 2); rows.push((await look()).rows); }
      await pg.evaluate(() => window.__flight.drawer(false)); await frames(pg, 2);
      ok(rows.every((x) => x === 1), `${n}: the page's bar is one row in every view (${rows})`);
    }
    // a mission with its bar, the state, the «slower» notice and a line of the coach (a stand-in: his words are not in this test)
    await pg.evaluate(() => window.__flight.mission.start('m2_taxi_runup')); await pg.waitForFunction(() => window.__flight.ready && document.querySelector('.fl-mtop').textContent, null, { timeout: 60000 });
    // in both languages: the English page runs the other way, its words must not (review EN-1); its longer mission line may leave no room
    // for the «slower» notice on a low stage, the least needed goes first (flight.css [data-fit])
    for (const lang of ['ar', 'en']) for (const [w, h] of sizes) for (const coach of [false, true]) {
      await pg.evaluate((l) => window.__ck.lang(l), lang); await size(w, h);
      await pg.evaluate((on) => { document.querySelector('[data-slow]').hidden = false; const c = document.querySelector('.fl-coach'); c.innerHTML = '<span class="fl-co-k" aria-hidden="true">!</span><span class="fl-co-t">كلام بديل للفحص بطول سطر المدرّب: خفّف السرعة قبل الدوران وارفع رجلك عن الفرامل.</span>'; c.hidden = !on; }, coach);
      await frames(pg, 4); const m = await look(), bad = clear(m, m.words), names = m.words.map((x) => x.k);
      for (const x of m.words) for (const y of m.ctl) if (cut(x, y) > 1) bad.push(`${x.k} on ${y.k}`);
      ok(!bad.length && names.includes(coach ? 'fl-coach' : 'fl-mtop') && (coach || lang === 'en' || names.includes('fl-slow')), `${w}x${h} in the app, ${lang}: a mission's words${coach ? ' with the coach' : ''} keep off the runway, the displays and the controls (${names.join(' ')}) ${bad.join('; ')}`);
      if (coach && w === 375) await pg.screenshot({ path: path.join(SHOTS, `overlay-app-${w}x${h}-words-${lang}.png`) });
    }
    ok(!pg._errs.length, `in the app: no error ${pg._errs.slice(0, 3).join(' | ')}`); await pg.context().close();
  }

  async function brakes(pg, n, touch) {   // on the runway
    const H = await hand(pg, touch);
    const hold = async (k) => H.drag((await box(pg, k)).c, [0, 0], () => sw(pg, 'pedals'));
    const l = await hold('brakeL'), r = await hold('brakeR'), two = await hold('brakes'); await frames(pg, 3); const none = await sw(pg, 'pedals');
    ok(l[1] > 0.5 && l[2] === 0 && r[2] > 0.5 && r[1] === 0, `${n}: the left and the right brake, each its own ${J([l, r])}`);
    ok(two[1] > 0.5 && two[2] > 0.5 && none[1] === 0 && none[2] === 0, `${n}: both brakes held, and let go ${J([two, none])}`);
  }

  async function hide(pg, n) {
    const btn = pg.locator('.fl-bar [data-ctl]'), byBar = (await btn.count()) === 1 && (await btn.isVisible());
    const flip = (v) => (byBar ? btn.click() : pg.evaluate((x) => window.__flight.flight.controls.setShown(x), v));
    await flip(false); await frames(pg, 2);
    const m = await pg.evaluate(measure), kept = await pg.evaluate(() => (JSON.parse(localStorage.getItem('birjis-flight-settings') || '{}') || {}).overlay);
    ok(!m.boxes.length && m.shownFlag === false && kept === false, `${n}: ${byBar ? "the bar's button" : 'setShown(false)'} hides every control and is remembered (${m.boxes.length}, ${m.shownFlag}, ${kept})`);
    await flip(true); await frames(pg, 2); const a = await pg.evaluate(measure);
    ok(a.boxes.length >= TARGETS_AIR.length && a.shownFlag === true, `${n}: and shows them again (${a.boxes.length})`);
  }

  async function headLook(pg, n, m, touch) {
    const H = await hand(pg, touch), at = await pg.evaluate(() => { const r = document.querySelector('.fl-stage').getBoundingClientRect(); return [r.left, r.top]; });
    const p0 = await pg.evaluate(() => window.__flight.rig.pose());
    await H.drag([at[0] + m.W / 2, at[1] + (m.horizon + m.glare) / 2], [60, 10]); await frames(pg, 2);
    const p1 = await pg.evaluate(() => window.__flight.rig.pose());
    ok(Math.abs(p1.yaw - p0.yaw) > 0.01, `${n}: a drag on the windshield turns the head (${r1(((p1.yaw - p0.yaw) * 180) / Math.PI)} degrees)`);
    await pg.evaluate(() => window.__flight.rig.resetLook({ instant: true })); await frames(pg, 2);
    const p2 = await pg.evaluate(() => window.__flight.rig.pose()); ok(Math.abs(p2.yaw - p0.yaw) < 1e-6 && Math.abs(p2.pitch - p0.pitch) < 1e-6, `${n}: and the eye comes back to its frame`);
  }

  // ---- a lesson's things
  async function spot(pg, n, touch) {
    const can = await pg.evaluate(() => (window.__ck && typeof window.__ck.show === 'function' ? 'ck' : window.__spot ? 'spot' : ''));
    if (!can) { skipped.push(`${n}: a lesson's things (no window.__ck.show or window.__spot on this page)`); return; }
    const show = async (hl, panel) => {
      await pg.evaluate(([c, hl, panel]) => { if (c === 'ck') window.__ck.show({ view: 'explore', hl, panel }); else window.__spot.show(hl, panel); }, [can, hl, panel]);
      await pg.waitForFunction(() => document.querySelector('.fl-spot') && !document.querySelector('.fl-spot').hidden && !window.__flight.rig.moving, null, { timeout: 15000 }); await frames(pg, 3);
    };
    const look = () => pg.evaluate(() => {
      const st = document.querySelector('.fl-stage').getBoundingClientRect(), el = document.querySelector('.fl-spot'), r = (e) => { const b = e.getBoundingClientRect(); return { x: b.left - st.left, y: b.top - st.top, w: b.width, h: b.height }; };
      const p = el.querySelector('path.a'), ln = el.querySelector('.fl-spot-line');
      return { on: !el.hidden, W: st.width, H: st.height, out: p ? r(p) : null, line: el.hidden ? null : r(ln), text: el.querySelector('.fl-spot-t').textContent, note: el.querySelector('.fl-spot-n').textContent, step: el.querySelector('.fl-spot-b bdi').textContent,
        btns: [...ln.querySelectorAll('button')].filter((b) => b.getClientRects().length).map(r), card: (() => { const c = [...document.querySelectorAll('.fl-dock .fl-card, .fl-dock [role="dialog"]')].find((e) => e.getClientRects().length); return c ? r(c) : null; })() };
    });
    const fit = (a, what) => {
      ok(a.on && a.out && a.out.w > 12 && a.out.x >= 0 && a.out.y >= 0 && a.out.x + a.out.w <= a.W && a.out.y + a.out.h <= a.H, `${n}: ${what} is outlined whole on the stage ${J(a.out)}`);
      ok(a.out && a.line && cut(a.out, a.line) === 0, `${n}: ${what}: the line keeps clear of it`);
      // the card lies where the page puts it (spot.rect says what it must keep clear of)
      if (can === 'ck' && a.card) ok(cut(a.out, a.card) === 0 && cut(a.line, a.card) === 0, `${n}: ${what}: its card keeps clear of it and of the line ${J([a.out, a.line, a.card])}`);
      ok(a.btns.length && a.btns.every((x) => x.w >= 44 && x.h >= 44), `${n}: ${what}: the line's buttons are 44 px`);
    };
    await show(['asi'], 'classic'); let a = await look();
    fit(a, 'asi'); ok(/[\u0600-\u06FF]/.test(a.text) && a.note.length > 10 && a.step === '1 / 2', `${n}: the line names it, says what differs and that there are two places (${a.step})`);
    await pg.screenshot({ path: path.join(SHOTS, `overlay-${n.replace(/\W+/g, '-')}-spot.png`) });
    await pg.locator('[data-spot="next"]').click(); await pg.waitForFunction(() => !window.__flight.rig.moving); await frames(pg, 3); a = await look();
    fit(a, 'the standby instrument'); ok(a.step === '2 / 2', `${n}: the arrow goes to the second place`);
    for (const [id, panel] of [['altimeter', 'classic'], ['hdg_knob', 'g1000']]) { await show([id], panel); fit(await look(), id); }
    await show(['throttle'], 'g1000'); a = await look(); fit(a, 'throttle');
    // a tap on the stage outside what is lit and outside the line and the card
    const H = await hand(pg, touch), at = await pg.evaluate(() => { const r = document.querySelector('.fl-stage').getBoundingClientRect(); return [r.left, r.top]; });
    const free = await pg.evaluate(() => {
      const st = document.querySelector('.fl-stage').getBoundingClientRect(), p = document.querySelector('.fl-spot path.a').getBoundingClientRect(), cv = document.querySelector('.fl-stage canvas');
      const bare = (x, y) => [[0, 0], [-20, 0], [20, 0], [0, -20], [0, 20]].every(([a, b]) => document.elementFromPoint(x + a, y + b) === cv);   // a browser gives a near touch to the button beside it
      for (let y = st.bottom - 24; y > st.top + 60; y -= 12) for (let x = st.left + 24; x < st.right - 24; x += 12) if ((x < p.left - 30 || x > p.right + 30 || y < p.top - 30 || y > p.bottom + 30) && bare(x, y)) return [x - st.left, y - st.top];
      return null;
    });
    if (free) { await H.tap([at[0] + free[0], at[1] + free[1]]); await frames(pg, 2); ok(!(await look()).on, `${n}: a tap outside clears it`); }
    else { await pg.locator('[data-spot="close"]').click(); ok(!(await look()).on, `${n}: its button clears it (no free place on the stage to tap)`); }
  }

  for (const [w, h, touch] of FRAMES) {
    const n = `${w}x${h}`; if (ONLY && !ONLY.includes(n)) continue;
    console.log(n);
    try {
      let pg = await open(w, h, touch, 'cruise');
      let m = await judge(pg, `${n} air right`, false); await seen(pg, `${n} air right`, m);
      await pg.evaluate(() => window.__flight.flight.settings.set({ hand: 'left' })); await frames(pg, 4);
      m = await judge(pg, `${n} air left`, false); await seen(pg, `${n} air left`, m);
      await pg.evaluate(() => window.__flight.flight.settings.set({ hand: 'right' })); await frames(pg, 4);
      await flyIt(pg, n, touch); if (touch) await twoFingers(pg, n); await headLook(pg, n, m, touch); await hide(pg, n);
      ok(!pg._errs.length, `${n} air: no error ${pg._errs.slice(0, 3).join(' | ')}`); await pg.context().close();
      pg = await open(w, h, touch, 'lineup');
      m = await judge(pg, `${n} runway right`, true); await seen(pg, `${n} runway right`, m); await brakes(pg, n, touch);
      await pg.evaluate(() => window.__flight.flight.settings.set({ hand: 'left' })); await frames(pg, 4); await judge(pg, `${n} runway left`, true);
      await spot(pg, n, touch);
      if (w === 390 || !touch) { await pg.evaluate(() => { window.__flight.flight.settings.set({ hand: 'right' }); window.__ck.show({ view: 'fly', start: 'cruise' }); }); await pg.waitForFunction(() => window.__ck.state().view === 'fly' && !window.__flight.rig.moving); await frames(pg, 4); await letGo(pg, n, touch); }
      ok(!pg._errs.length, `${n} runway: no error ${pg._errs.slice(0, 3).join(' | ')}`); await pg.context().close();
    } catch (e) { ok(false, `${n}: ${String(e.stack || e).slice(0, 600)}`); }
  }
  if (!ONLY || ONLY.includes('app')) for (const touch of [true, false]) { console.log(`in the app, ${touch ? 'touch' : 'mouse'}`); try { await inApp(touch); } catch (e) { ok(false, `in the app: ${String(e.stack || e).slice(0, 600)}`); } }
  await b.close(); srv.close();
  for (const s of skipped) console.log('  skipped: ' + s);
  console.log(`flight_overlay_test: ${oks.length} passed, ${fails.length} failed${skipped.length ? `, ${skipped.length} skipped` : ''} (shots: ${SHOTS})`);
  if (fails.length) { for (const f of fails) console.log('FAIL ' + f); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
