// The live cockpit /c172/flight/ in Chromium (SwiftShader), with real clicks and taps (site/v2/flight/main.js, docs/flight-contract.md).
// At 390x844 (phone, touch), 844x390 (phone on its side, touch) and 1280x800 (desktop, mouse):
//   - the start screen and its cards; entering the cockpit
//   - EVERY operable element of data/cockpit-controls.json valid for the variant is activated through its hit button (a tap, or a
//     group target that opens the bottom sheet) and then through the sheet where it is a knob or a lever; sys.sw[state_key] must
//     change: keys count up, toggles flip, rotaries step, knobs and levers move, the yoke and the pedals move and spring back
//   - spring positions (START, TEST, RESET) by a long press on the hit button; a knob turned by a vertical drag; a head look by a
//     drag on empty space
//   - every hit button and every control of every sheet opened is at least 44x44 CSS px
//   - renderer.info.render.calls <= 100 at every camera preset (a screenshot of each preset at each size)
//   - 2017-2022: the standby instruments and their knob, the variant saved under "birjis-ck-var", the systems kept across the switch
//   - leaving the cockpit gives renderer.info.memory (geometries, textures, programs) back to its starting numbers
//   - no console error and no page error anywhere
// At 1280x800 also: the five modes (explore free; the four others locked for a visitor with no /api/cockpit/1 request, and running for
// a subscriber with the stub), the checklist ticking a step from a real tap, and the page without WebGL.
// Stubs: /api/auth/me, /api/cockpit/1 (placeholder words with the field names of content/c172/cockpit-modes.json; never its text),
// /api/progress. usage: node tests/flight_cockpit_test.js  (FLIGHT_SHOTS=<dir> keeps the screenshots there)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const CONTROLS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/cockpit-controls.json'), 'utf8'));
const ROWS = CONTROLS.controls, byId = new Map(ROWS.map((c) => [c.id, c])), PRESETS = Object.keys(CONTROLS.cameras);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
// a subscriber of section 1 (no address anywhere: the header chip only shows the part of "email" before an @)
const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
const VISITOR = { user: null, config: {} };
// the subscriber texts, as placeholders: the field names of content/c172/cockpit-modes.json, public hotspot ids from the controls data
const HS = (id) => byId.get(id).hotspot;
const MODES_STUB = {
  checklist: ['master_bat', 'fuel_selector', 'parking_brake'].map((id, i) => ({ panels: ['nxi', 'classic'], hotspots: { nxi: HS(id), classic: HS(id) }, phase_ar: 'مرحلة تجريبية', step_ar: `خطوة تجريبية ${i + 1}`, step_en: `Placeholder step ${i + 1}` })),
  sim_intro_ar: 'نص تجريبي للمحاكاة', sim_realign_ar: 'نص تجريبي', fail_intro_ar: 'نص تجريبي للأعطال',
  failures: { alt_static: { effect_ar: 'أثر تجريبي' }, vac: { effect_ar: 'أثر تجريبي' }, backup: { effect_ar: 'أثر تجريبي' } }, facts_used: [],
};
const SIZES = [{ w: 390, h: 844, touch: true }, { w: 844, h: 390, touch: true }, { w: 1280, h: 800, touch: false }];
const operable = (c) => c.type !== 'display';
const kindOf = (c) => {   // the rule of ui.js sheetKind
  const p = c.positions;
  if (c.type === 'momentary') return 'press';
  if ((c.type === 'toggle' || c.type === 'rotary') && Array.isArray(p)) return 'positions';
  if (c.type === 'knob' && p && !Array.isArray(p)) return p.encoder ? 'encoder' : 'slider';
  if (c.type === 'lever' && Array.isArray(p)) return 'detents';
  if (c.type === 'lever' && p && Array.isArray(p.axes)) return 'pad';
  return 'display';
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o)); const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const fails = [], oks = []; const ok = (c, m) => (c ? oks : fails).push(m);

  // a page with the stubs; pg._errs collects console errors and page errors, pg._ck counts /api/cockpit/1 requests
  async function open(o) {
    const ctx = await b.newContext({ viewport: { width: o.w, height: o.h }, isMobile: o.touch, hasTouch: o.touch, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const pg = await ctx.newPage();
    pg._errs = [];
    pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    pg._ck = 0;
    await pg.route('**/api/cockpit/1', (r) => { pg._ck++; return r.fulfill({ status: o.paid ? 200 : 401, contentType: 'application/json', body: JSON.stringify(o.paid ? { modes: MODES_STUB, facts: {} } : { error: 'signin', section: 1 }) }); });
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o.paid ? PAID_ME : VISITOR) }));
    await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
    if (o.nogl) await pg.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await pg.goto(U + '/c172/flight/');
    await pg.waitForFunction('window.__flight && document.querySelector("[data-enter]")', null, { timeout: 30000 });
    if (o.paid) await pg.waitForFunction('window.__flight.paid', null, { timeout: 10000 });
    else await pg.waitForTimeout(300);
    return pg;
  }
  const sw = (pg, key) => pg.evaluate((k) => { const v = window.__flight.sys.sw[k]; return v === undefined ? null : JSON.parse(JSON.stringify(v)); }, key);
  const st = (pg) => pg.evaluate('window.__flight.state()');
  async function closeAll(pg) {
    for (let i = 0; i < 4; i++) { const s = await st(pg); if (!s.sheet && !s.card) return; await pg.keyboard.press('Escape'); await pg.waitForTimeout(60); }
  }
  async function preset(pg, name) {
    await pg.click(`.fl-presets [data-preset="${name}"]`);
    await pg.waitForFunction((n) => window.__flight.rig.preset === n && !window.__flight.rig.moving, name, { timeout: 5000 });
    await pg.waitForTimeout(80);   // one frame: the hit buttons follow the camera
  }
  // a point of the hit button of `id` that no other button covers: [{ x, y, kind, ids }] (one per button, the clickable ones)
  const targets = (pg, id) => pg.evaluate((id) => {
    window.__flight.hits();   // lays the buttons out for the current camera
    const out = [];
    for (const el of document.querySelectorAll('.fl-hit')) {
      if (!el.dataset.ids.split(' ').includes(id)) continue;
      const r = el.getBoundingClientRect();
      const fr = [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9];
      let pt = null;
      for (const fy of fr) { for (const fx of fr) { const x = r.left + r.width * fx, y = r.top + r.height * fy; if (x < 1 || y < 1 || x > innerWidth - 1 || y > innerHeight - 1) continue; if (document.elementFromPoint(x, y) === el) { pt = { x, y }; break; } } if (pt) break; }
      if (pt) out.push({ ...pt, kind: el.dataset.kind, ids: el.dataset.ids.split(' '), w: r.width, h: r.height });
    }
    return out;
  }, id);
  async function findTarget(pg, c) {
    if (c.camera) await preset(pg, c.camera);
    let t = await targets(pg, c.id);
    if (!t.length) { await pg.evaluate((id) => window.__flight.focus([id]), c.id); await pg.waitForTimeout(80); t = await targets(pg, c.id); }
    return t[0] || null;
  }
  const tap = async (pg, o, p) => { if (o.touch) await pg.touchscreen.tap(p.x, p.y); else await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(60); };
  // the controls of the open sheet smaller than 44x44
  const smallInSheet = (pg) => pg.evaluate(() => [...document.querySelectorAll('.fl-sheet button, .fl-sheet input, .fl-sheet [tabindex]')]
    .filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return { c: e.className, w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.w < 44 || x.h < 44));
  // a real click on a control inside the sheet section of `id`
  async function sheetClick(pg, id, sel, idx = 0) {
    const loc = pg.locator(`.fl-sheet .fl-sec[data-id="${id}"] ${sel}`).nth(idx);
    await loc.scrollIntoViewIfNeeded();
    await loc.click();
    await pg.waitForTimeout(60);
  }

  // activates element c through the cockpit (hit button, then the sheet where it has one); returns a failure text or ""
  async function activate(pg, o, c, smalls) {
    await closeAll(pg);
    const key = c.state_key, kind = kindOf(c);
    const t = await findTarget(pg, c);
    if (!t) return 'no hit button reachable';
    const before = await sw(pg, key);
    await tap(pg, o, t);
    const s = await st(pg);
    let sheetOpen = !!(s.sheet && s.sheet.includes(c.id));
    if (t.kind === 'one') {
      if (kind === 'positions' || kind === 'press') {
        const after = await sw(pg, key);
        if (c.value !== undefined) return after === c.value ? '' : `tap: ${key} ${before} -> ${after}, want ${c.value}`;
        if (kind === 'press') return after === before + 1 ? '' : `tap: key count ${before} -> ${after}`;
        return after !== before && c.positions.includes(after) ? '' : `tap: ${key} ${before} -> ${after}`;
      }
      if (!sheetOpen) return `tap on a ${kind} did not open its sheet (${JSON.stringify(s.sheet)})`;
    } else if (!sheetOpen) return `group target ${JSON.stringify(t.ids)} did not open a sheet with it (${JSON.stringify(s.sheet)})`;
    // in the sheet
    smalls.push(...(await smallInSheet(pg)).map((x) => `${c.id}: ${x.c} ${x.w}x${x.h}`));
    if (kind === 'positions') {
      const idx = await pg.evaluate((id) => [...document.querySelectorAll(`.fl-sheet .fl-sec[data-id="${id}"] .fl-pos .fl-big`)].findIndex((b) => b.getAttribute('aria-pressed') === 'false' && !b.querySelector('small')), c.id);
      if (idx < 0) return 'sheet: no other position button';
      await sheetClick(pg, c.id, '.fl-pos .fl-big', idx);
    } else if (kind === 'press') {
      await sheetClick(pg, c.id, '.fl-press');
    } else if (kind === 'slider') {
      await sheetClick(pg, c.id, '.fl-step', Number(before) >= c.positions.max ? 0 : 1);   // in the DOM: −, the slider, +
      if (!(await pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"] input.fl-range`).count())) return 'sheet: no slider';
    } else if (kind === 'encoder') {
      await sheetClick(pg, c.id, '.fl-step', 1);
      const after = await sw(pg, key);
      return after === before + 1 ? '' : `sheet +: clicks ${before} -> ${after}`;
    } else if (kind === 'detents') {
      const idx = c.positions.findIndex((p) => p !== before && Number(p) !== Number(before));
      await sheetClick(pg, c.id, '.fl-pos .fl-big', idx);
      const after = await sw(pg, key);
      return Number(after) === c.positions[idx] ? '' : `sheet detent: ${before} -> ${after}`;
    } else if (kind === 'pad') {
      const pad = pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"] .fl-pad`);
      await pad.scrollIntoViewIfNeeded();
      const r = await pad.boundingBox();
      await pg.mouse.move(r.x + r.width * 0.85, r.y + r.height * 0.2);
      await pg.mouse.down(); await pg.waitForTimeout(80);
      const held = await sw(pg, key);
      await pg.mouse.up(); await pg.waitForTimeout(80);
      const back = await sw(pg, key);
      if (!(Array.isArray(held) && held.some((x) => Math.abs(x) > 0.3))) return `pad held: ${JSON.stringify(held)}`;
      if (!back.every((x) => x === 0)) return `pad did not spring back: ${JSON.stringify(back)}`;
      if (c.positions.axes.includes('brake_left')) {   // the brake buttons are held
        const bl = pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"] .fl-pos .fl-big`).first();
        await bl.scrollIntoViewIfNeeded();
        const br = await bl.boundingBox();
        await pg.mouse.move(br.x + br.width / 2, br.y + br.height / 2); await pg.mouse.down(); await pg.waitForTimeout(80);
        const brk = await sw(pg, key); await pg.mouse.up(); await pg.waitForTimeout(80);
        const brk2 = await sw(pg, key);
        if (!(brk[1] === 1 && brk2[1] === 0)) return `left brake hold: ${JSON.stringify(brk)} then ${JSON.stringify(brk2)}`;
      }
      return '';
    }
    const after = await sw(pg, key);
    if (c.value !== undefined) return after === c.value ? '' : `sheet: ${before} -> ${after}, want ${c.value}`;
    if (kind === 'press') return after === before + 1 ? '' : `sheet press: ${before} -> ${after}`;
    return !same(after, before) ? '' : `sheet: ${key} stayed ${JSON.stringify(before)}`;
  }

  for (const o of SIZES) {
    const tag = `${o.w}x${o.h}`;
    const pg = await open({ ...o, paid: false });
    // ---- start screen
    const startUi = await pg.evaluate(() => ({ cards: [...document.querySelectorAll('.fl-start .card h3')].map((h) => h.textContent), soon: document.querySelectorAll('.fl-soon[aria-disabled="true"]').length,
      links: [...document.querySelectorAll('.fl-start a')].map((a) => a.getAttribute('href')), notice: (document.getElementById('flNotice') || {}).textContent || '' }));
    ok(same(startUi.cards, ['القمرة', 'المهمات', 'رحلة كاملة', 'طيران حر', 'دفتر الطيار']) && startUi.soon === 4, `${tag} start: the cockpit card and four «قريباً» cards ${JSON.stringify(startUi.cards)}`);
    ok(startUi.links.includes('/c172/') && startUi.links.includes('/c172/cockpit/') && /ليست بيانات تشغيل/.test(startUi.notice), `${tag} start: links /c172/ and /c172/cockpit/, and the notice`);
    await pg.click('[data-enter]');
    await pg.waitForFunction('window.__flight.ready', null, { timeout: 60000 });
    await pg.waitForTimeout(300);
    const s0 = await st(pg);
    ok(s0.screen === 'cockpit' && s0.variant === '2023+' && s0.preset === 'eye' && s0.mode.mode === 'explore', `${tag} cockpit: open, 2023+ by default, eye preset, explore`);
    const dirs = await pg.evaluate(() => ({ app: document.querySelector('.fl-app').getAttribute('dir'), stage: document.querySelector('.fl-stage').getAttribute('dir'), hits: document.querySelector('.fl-hitlayer').getAttribute('dir'),
      canvas: getComputedStyle(document.querySelector('.fl-canvas')).direction, scrollX: document.documentElement.scrollWidth > innerWidth, inert: document.querySelector('main').inert && document.querySelector('header.top').inert }));
    ok(dirs.app === 'rtl' && dirs.stage === 'ltr' && dirs.hits === 'ltr' && dirs.canvas === 'ltr' && !dirs.scrollX && dirs.inert, `${tag} cockpit: the UI is RTL, the scene and the hit layer LTR, no sideways scroll, the page behind inert ${JSON.stringify(dirs)}`);

    // ---- every preset: hit sizes, draw calls, a screenshot
    for (const p of PRESETS) {
      await preset(pg, p);
      const calls = (await pg.evaluate('window.__flight.render()')).calls;
      const small = await pg.evaluate(() => window.__flight.hits().filter((h) => h.width < 43.5 || h.height < 43.5).map((h) => `${h.ids.join(',')} ${Math.round(h.width)}x${Math.round(h.height)}`));
      const n = await pg.evaluate(() => window.__flight.hits().length);
      ok(calls > 0 && calls <= 100, `${tag} preset ${p}: ${calls} draw calls (<= 100)`);
      ok(n > 0 && !small.length, `${tag} preset ${p}: ${n} hit buttons, all at least 44x44 ${small.slice(0, 5).join(' ')}`);
      await pg.waitForTimeout(150);
      await pg.screenshot({ path: path.join(SHOTS, `${tag}-${p}.png`) });
      const pressed = await pg.evaluate(() => [...document.querySelectorAll('.fl-presets [aria-pressed="true"]')].map((b) => b.dataset.preset));
      ok(same(pressed, [p]), `${tag} preset ${p}: its button is the pressed one`);
    }

    // ---- every operable element of 2023+, through the cockpit
    const vr = (v) => ROWS.filter((c) => operable(c) && (!c.variant || c.variant === v));
    const order = (list) => { const a = list.filter((c) => c.id !== 'aud_com1'), i = a.findIndex((c) => c.id === 'aud_com2'); a.splice(i + 1, 0, byId.get('aud_com1')); return a; };   // COM2 first: COM1 is the default
    const smalls = [], bad = [];
    let done = 0;
    for (const c of order(vr('2023+'))) {
      let why = '';
      try { why = await activate(pg, o, c, smalls); } catch (e) { why = 'error: ' + String(e.message || e).split('\n')[0]; }
      if (why) bad.push(`${c.id} (${why})`); else done++;
    }
    await closeAll(pg);
    ok(!bad.length, `${tag} 2023+: ${done} of ${vr('2023+').length} operable elements acted on through their hit button or sheet ${bad.slice(0, 8).join('; ')}`);
    ok(!smalls.length, `${tag} 2023+: every control of every sheet opened is at least 44x44 ${smalls.slice(0, 6).join('; ')}`);

    // ---- spring positions by a long press on the hit button (the switch springs back when let go)
    for (const id of ['stby_batt', 'elt', 'ignition']) {
      const c = byId.get(id), spring = Object.keys(c.momentary_to)[0], back = c.momentary_to[spring];
      await closeAll(pg);
      const t = await findTarget(pg, c);
      if (!t || t.kind !== 'one') { ok(false, `${tag} long press ${id}: no single hit button`); continue; }
      await pg.mouse.move(t.x, t.y); await pg.mouse.down(); await pg.waitForTimeout(800);
      const held = await sw(pg, c.state_key);
      await pg.mouse.up(); await pg.waitForTimeout(120);
      const rel = await sw(pg, c.state_key), card = (await st(pg)).card;
      ok(held === spring && rel === back && card === id, `${tag} long press ${id}: ${held} while held, ${rel} when let go (want ${spring} then ${back}), card shown`);
    }
    // ---- a knob turned by a vertical drag (up = more)
    {
      await closeAll(pg);
      const c = byId.get('trim'), t = await findTarget(pg, c), before = await sw(pg, 'ctl.trim');
      if (t) { await pg.mouse.move(t.x, t.y); await pg.mouse.down(); for (let i = 1; i <= 6; i++) { await pg.mouse.move(t.x, t.y - i * 10); await pg.waitForTimeout(16); } await pg.mouse.up(); await pg.waitForTimeout(100); }
      const after = await sw(pg, 'ctl.trim'), s = await st(pg);
      ok(t && after > before && !s.sheet, `${tag} trim wheel: a drag up turns it (${before} -> ${after}) and opens no sheet`);
    }
    // ---- head look: a drag on empty space
    {
      await closeAll(pg);
      await preset(pg, 'eye');
      const pt = await pg.evaluate(() => { const r = document.querySelector('.fl-stage').getBoundingClientRect(); for (let fy = 0.15; fy < 0.9; fy += 0.05) for (let fx = 0.3; fx < 0.8; fx += 0.05) { const x = r.left + r.width * fx, y = r.top + r.height * fy; if (document.elementFromPoint(x, y)?.classList.contains('fl-canvas')) return { x, y }; } return null; });
      const l0 = await pg.evaluate('window.__flight.rig.pose().look');
      if (pt) { await pg.mouse.move(pt.x, pt.y); await pg.mouse.down(); for (let i = 1; i <= 5; i++) { await pg.mouse.move(pt.x + i * 12, pt.y + i * 4); await pg.waitForTimeout(16); } await pg.mouse.up(); }
      const l1 = await pg.evaluate('window.__flight.rig.pose().look'), s = await st(pg);
      ok(pt && !same(l0, l1) && !s.card && !s.sheet, `${tag} head look: a drag on empty space turns the head ${JSON.stringify(l0)} -> ${JSON.stringify(l1)} and activates nothing`);
    }

    // ---- 2017-2022: the standby instruments, their knob, the variant saved, the systems kept
    {
      await closeAll(pg);
      const keep = await pg.evaluate(() => ({ bat: window.__flight.sys.sw['elec.bat'], sel: window.__flight.sys.sw['fuel.selector'], trim: window.__flight.sys.sw['ctl.trim'] }));
      await pg.selectOption('.fl-bar [data-var]', '2017-2022');
      await pg.waitForTimeout(150);
      const s = await st(pg), saved = await pg.evaluate(() => localStorage.getItem('birjis-ck-var'));
      const kept = await pg.evaluate(() => ({ bat: window.__flight.sys.sw['elec.bat'], sel: window.__flight.sys.sw['fuel.selector'], trim: window.__flight.sys.sw['ctl.trim'] }));
      ok(s.variant === '2017-2022' && saved === '2017-2022' && s.mode.variant === '2017-2022' && same(keep, kept), `${tag} 2017-2022: switched, saved under birjis-ck-var, switches kept ${JSON.stringify(kept)}`);
      const ids = new Set();   // every element with a hit button at some preset (a phone held upright zooms in: the head look pans)
      for (const p of PRESETS) { await preset(pg, p); for (const i of await pg.evaluate(() => window.__flight.hits().flatMap((h) => h.ids))) ids.add(i); }
      const sbReach = [];
      for (const id of ['sb_asi', 'sb_ai', 'sb_alt', 'sb_alt_baro']) if (ids.has(id) || (await findTarget(pg, byId.get(id)))) sbReach.push(id);
      const gi = await pg.evaluate(() => window.__flight.focus(['gi275', 'gi275_knob']));
      ok(sbReach.length === 4 && !ids.has('gi275') && !ids.has('gi275_knob') && gi === false, `${tag} 2017-2022: the three standby dials and their knob have hit buttons (${sbReach.join(' ')}), the GI 275 none`);
      const bad2 = [], smalls2 = [];
      for (const c of vr('2017-2022').filter((c) => c.variant === '2017-2022')) { const why = await activate(pg, o, c, smalls2); if (why) bad2.push(`${c.id} (${why})`); }
      for (const id of ['sb_asi', 'sb_ai', 'sb_alt']) { await closeAll(pg); const t = await findTarget(pg, byId.get(id)); if (t) await tap(pg, o, t); const cs = await st(pg); if (cs.card !== id) bad2.push(`${id} (no card)`); }
      await closeAll(pg);
      ok(!bad2.length && !smalls2.length, `${tag} 2017-2022: sb_alt_baro turns nav.sb_baro from its sheet, the dials show their cards ${bad2.join('; ')} ${smalls2.join('; ')}`);
      const drawn = await pg.evaluate(() => { const st = window.__flight.cockpit.stats(); return st.meshes; });
      ok(drawn > 0 && (await pg.evaluate('window.__flight.render()')).calls <= 100, `${tag} 2017-2022: draw calls still <= 100`);
      await pg.screenshot({ path: path.join(SHOTS, `${tag}-panel-2017-2022.png`) });
    }

    // ---- leave: the memory comes back
    {
      await closeAll(pg);
      await pg.click('.fl-bar [data-leave]');
      await pg.waitForFunction('window.__flight.screen === "start"', null, { timeout: 5000 });
      const L = await pg.evaluate('window.__flight.lastLeave'), gone = await pg.evaluate('!document.querySelector(".fl-app") && !document.documentElement.classList.contains("fl-lock") && location.hash === "" && !document.querySelector("main").inert && document.activeElement === document.querySelector("[data-enter]")');
      ok(L && L.same && same(L.start, L.end), `${tag} leave: renderer.info.memory back to its start ${JSON.stringify(L)}`);
      ok(gone, `${tag} leave: the cockpit screen is gone, the page scrolls and takes the focus again (on the cockpit card)`);
      // the saved variant opens next time
      await pg.click('[data-enter]'); await pg.waitForFunction('window.__flight.ready', null, { timeout: 60000 });
      const v = await pg.evaluate(() => [window.__flight.state().variant, document.querySelector('.fl-bar [data-var]').value]);
      ok(same(v, ['2017-2022', '2017-2022']), `${tag} re-enter: the saved variant 2017-2022 is back`);
      await pg.goBack(); await pg.waitForFunction('window.__flight.screen === "start"', null, { timeout: 5000 });
      const L2 = await pg.evaluate('window.__flight.lastLeave');
      ok(L2 && L2.same, `${tag} the browser's back button leaves the cockpit and frees it too`);
    }
    ok(pg._ck === 0, `${tag} visitor: no /api/cockpit/1 request`);
    ok(!pg._errs.length, `${tag}: no console or page error ${pg._errs.slice(0, 3).join(' | ')}`);
    await pg.context().close();
  }

  // ---- the five modes (1280x800): a visitor sees the lock, a subscriber runs them
  {
    const o = SIZES[2];
    const pv = await open({ ...o, paid: false });
    await pv.click('[data-enter]'); await pv.waitForFunction('window.__flight.ready', null, { timeout: 60000 });
    const res = {};
    for (const m of ['explore', 'quiz', 'check', 'sim', 'fail']) { await pv.click(`.fl-mtabs [data-m="${m}"]`); await pv.waitForTimeout(100); res[m] = await pv.evaluate(() => ({ locked: !!document.querySelector('.fl-modebox .locked'), buy: (document.querySelector('.fl-modebox .locked a') || {}).getAttribute?.('href') || '' })); }
    ok(!res.explore.locked && ['quiz', 'check', 'sim', 'fail'].every((m) => res[m].locked && res[m].buy === '/account/?buy=1'), `visitor: explore free, the four others locked with the subscribe link ${JSON.stringify(res)}`);
    ok(pv._ck === 0, 'visitor: the subscriber texts are never asked for');
    ok(!pv._errs.length, `visitor modes: no console or page error ${pv._errs.slice(0, 3).join(' | ')}`);
    await pv.context().close();

    const pp = await open({ ...o, paid: true });
    await pp.click('[data-enter]'); await pp.waitForFunction('window.__flight.ready', null, { timeout: 60000 });
    await pp.waitForFunction('window.__flight.state().mode.texts === "ready"', null, { timeout: 10000 });
    await pp.click('.fl-mtabs [data-m="quiz"]'); await pp.waitForTimeout(100);
    const q = await pp.evaluate(() => ({ s: window.__flight.state().mode.quiz, h: (document.querySelector('.fl-modebox h3') || {}).textContent || '' }));
    ok(q.s && q.s.ids.length === 10 && /أين/.test(q.h), `subscriber quiz: 10 questions («${q.h}»)`);
    // answer the first question with a real tap on the right element
    {
      const need = q.s.ids[0], el = ROWS.find((c) => c.hotspot === need && (!c.variant || c.variant === '2023+'));
      const t = el && (await findTarget(pp, el));
      if (t) await tap(pp, o, t);
      if (t && t.kind === 'group') await pp.click(`.fl-sheet .fl-sec[data-id="${el.id}"] .fl-pick`);   // the quiz's chooser for a group target
      await pp.waitForTimeout(150);
      const q2 = await pp.evaluate(() => window.__flight.state().mode.quiz);
      const s = await sw(pp, el ? el.state_key : 'x');
      ok(t && q2 && q2.score === 1 && q2.i === 1, `subscriber quiz: a tap on the right element scores (${need} via ${el && el.id}: ${JSON.stringify(q2 && { i: q2.i, score: q2.score })}, element state ${JSON.stringify(s)})`);
    }
    await pp.click('.fl-mtabs [data-m="check"]'); await pp.waitForTimeout(200);
    const ck = await pp.evaluate(() => ({ s: window.__flight.state().mode.check, step: (document.querySelector('.fl-ckstep') || {}).textContent || '', lit: window.__flight.cockpit.highlights().step }));
    ok(ck.s && ck.s.n === 3 && ck.s.ids.length > 0 && /خطوة تجريبية 1/.test(ck.step) && same(ck.lit, ck.s.ids), `subscriber checklist: the stub's steps, the step's elements lit ${JSON.stringify(ck.s)}`);
    {
      const c = byId.get(ck.s.ids[0]), t = await findTarget(pp, c);
      if (t) await tap(pp, o, t);
      await pp.waitForTimeout(150);
      const s2 = await pp.evaluate(() => window.__flight.state().mode.check);
      ok(t && s2.done.includes(0), `subscriber checklist: operating ${c.id} from its hit button ticks the step ${JSON.stringify(s2.done)}`);
    }
    await closeAll(pp);
    await pp.click('.fl-mtabs [data-m="sim"]'); await pp.waitForTimeout(200);
    const sim = await pp.evaluate(() => ({ sv: window.__flight.state().mode.simView, sliders: document.querySelectorAll('.fl-modebox .sims input[type=range]').length }));
    ok(sim.sv && sim.sv.source === 'sim' && sim.sliders === 6, `subscriber simulation: the sliders and the simulated view ${JSON.stringify(sim.sv && sim.sv.air)}`);
    await pp.click('.fl-mtabs [data-m="fail"]'); await pp.waitForTimeout(200);
    await pp.click('.fl-modebox [data-f="backup"]'); await pp.waitForTimeout(150);
    const fl = await pp.evaluate(() => ({ f: window.__flight.state().mode.fail, sw: window.__flight.sys.sw['disp.backup'], pressed: document.querySelector('.fl-modebox [data-f="backup"]').getAttribute('aria-pressed') }));
    ok(fl.f.backup && fl.sw === 'ON' && fl.pressed === 'true', `subscriber failures: DISPLAY BACKUP from the mode sets disp.backup ${JSON.stringify(fl)}`);
    await pp.click('.fl-mtabs [data-m="explore"]'); await pp.waitForTimeout(100);
    ok(!(await pp.evaluate('!!document.querySelector(".fl-modebox .locked")')) && pp._ck === 1, `subscriber: explore open, /api/cockpit/1 asked once (${pp._ck})`);
    // the spring position from the sheet's hold button (card → «تحكّم به بأزرار كبيرة»)
    {
      await closeAll(pp);
      const c = byId.get('stby_batt'), t = await findTarget(pp, c);
      await tap(pp, o, t); await closeAll(pp);   // a tap steps it (and shows the card); close and open its sheet from the card
      await tap(pp, o, t);
      await pp.click('.fl-card [data-control]'); await pp.waitForTimeout(100);
      const btn = pp.locator('.fl-sheet .fl-sec[data-id="stby_batt"] .fl-pos .fl-big', { hasText: 'TEST' });
      const r = await btn.boundingBox();
      await pp.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await pp.mouse.down(); await pp.waitForTimeout(150);
      const held = await sw(pp, 'elec.stby'); await pp.mouse.up(); await pp.waitForTimeout(100);
      const rel = await sw(pp, 'elec.stby');
      ok(held === 'TEST' && rel === 'OFF', `sheet hold: STBY BATT TEST while held, OFF when let go (${held} -> ${rel})`);
    }
    ok(!pp._errs.length, `subscriber modes: no console or page error ${pp._errs.slice(0, 3).join(' | ')}`);
    await pp.context().close();
  }

  // ---- no WebGL: a message with the flat cockpit's link, no error
  {
    const pn = await open({ ...SIZES[0], paid: false, nogl: true });
    await pn.click('[data-enter]'); await pn.waitForTimeout(300);
    const m = await pn.evaluate(() => ({ box: !!document.querySelector('.fl-nogl'), link: (document.querySelector('.fl-nogl a') || {}).getAttribute?.('href'), app: !!document.querySelector('.fl-app'), screen: window.__flight.screen }));
    ok(m.box && m.link === '/c172/cockpit/' && !m.app && m.screen === 'start', `no WebGL: a message linking /c172/cockpit/, no cockpit screen ${JSON.stringify(m)}`);
    ok(!pn._errs.length, `no WebGL: no console or page error ${pn._errs.slice(0, 3).join(' | ')}`);
    await pn.context().close();
  }

  await b.close(); srv.close();
  oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  console.log(`screenshots: ${SHOTS}`);
  console.log(fails.length ? `FLIGHT COCKPIT FAILED: ${fails.length}` : `FLIGHT COCKPIT OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
