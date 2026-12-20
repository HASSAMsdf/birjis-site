// The live cockpit /c172/flight/ in Chromium (SwiftShader), with real clicks and taps (site/v2/flight/main.js, docs/flight-contract.md).
// At 390x844 (phone, touch), 844x390 (phone on its side, touch) and 1280x800 (desktop, mouse):
//   - the start screen and its cards; entering the cockpit
//   - EVERY operable element of data/cockpit-controls.json valid for the variant is activated through its hit button (a tap, or a
//     group target that opens the bottom sheet) and then through the sheet where it is a knob or a lever; sys.sw[state_key] must
//     change: keys count up, toggles flip, rotaries step, knobs and levers move, the yoke and the pedals move and spring back
//   - an element whose every other position springs back (the two halves of the manual trim switch: NOSE DN / NOSE UP -> OFF) is
//     held there (its own hit button, else its sheet's button) and must spring back when let go
//   - spring positions (START, TEST, RESET) by a long press on the hit button; a knob turned by a vertical drag; a head look by a
//     drag on empty space
//   - every hit button and every control of every sheet opened is at least 44x44 CSS px
//   - every view the bar offers (the presets of the data, the derived "yoke" view, the halves of a preset split on a narrow screen):
//     renderer.info.render.calls <= 100, a screenshot, and a tap at the projected centre of every visible element (elementFromPoint)
//     lands on a hit button that holds that element (its own, or a group/chooser that lists it), never a neighbour's
//   - no operable element needs the test-only __flight.focus: each has a hit button at a view of its own camera (or a view derived
//     from it), and the tests below reach it there; a chooser (a big ad hoc group) is gone through like a user would
//   - the keys on the wheel: PTT, A/P TRIM DISC and the hand microphone are held from their hit button, and PTT and A/P TRIM DISC
//     from the yokes' sheet as well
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
const ROWS = CONTROLS.controls, byId = new Map(ROWS.map((c) => [c.id, c]));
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
  // the views of the bar: [{ preset, part, parts, of, label }] (a preset split on a narrow screen has one button per part)
  const views = (pg) => pg.evaluate(() => { const meta = window.__flight.views(); return [...document.querySelectorAll('.fl-presets [data-preset]')].map((e) => {
    const m = meta.find((v) => v.name === e.dataset.preset && v.part === +e.dataset.part) || {}; return { preset: e.dataset.preset, part: +e.dataset.part, parts: m.parts || 1, of: m.of || null, label: e.textContent.trim() }; }); });
  const viewName = (v) => v.preset + (v.parts > 1 ? `-${v.part}` : '');
  async function view(pg, v) {
    await pg.click(`.fl-presets [data-preset="${v.preset}"][data-part="${v.part}"]`);
    await pg.waitForFunction((v) => window.__flight.rig.preset === v.preset && window.__flight.rig.part === v.part && !window.__flight.rig.moving, v, { timeout: 5000 });
    await pg.waitForTimeout(80);   // one frame: the hit buttons follow the camera
  }
  const preset = (pg, name) => view(pg, { preset: name, part: 0 });
  // the views where element c is looked for: its camera's own (every part), then the views derived from it ("yoke" of "eye")
  const viewsOf = async (pg, c) => { const vs = await views(pg); return [...vs.filter((v) => v.preset === c.camera), ...vs.filter((v) => v.of && v.of === c.camera)]; };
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
  // a hit button of c at one of its views, as a user finds it (no __flight.focus): { x, y, kind, ids, view } or null.
  // one: only a one-element button; prefer: a one-element button if any view has it, else any
  async function findTarget(pg, c, opt = {}) {
    let any = null;
    for (const v of await viewsOf(pg, c)) {
      await view(pg, v);
      const t = await targets(pg, c.id);
      const one = t.find((x) => x.kind === 'one');
      if (one) return { ...one, view: v };
      if (t.length && !any && !opt.one) { any = { ...t[0], view: v }; if (!opt.prefer) return any; }
    }
    if (any) await view(pg, any.view);
    return any;
  }
  // after a tap on a group target: a big ad hoc group opens a chooser first (one choice per element, a designated group as one
  // choice); pick the one that holds c, like a user. Returns true when there was a chooser.
  async function throughChooser(pg, c) {
    if (!(await pg.locator('.fl-sheet .fl-pick').count())) return false;
    let loc = pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"] .fl-pick`);
    if (!(await loc.count()) && c.group) loc = pg.locator(`.fl-sheet .fl-sec[data-id="group:${c.group}"] .fl-pick`);
    if (!(await loc.count())) return true;
    await loc.first().scrollIntoViewIfNeeded(); await loc.first().click(); await pg.waitForTimeout(80);
    return true;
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

  // an element whose only steady position is its rest position (every other one springs back): acting on it = holding a spring
  // position, on its own hit button (at) or on its sheet's button; it must read that position while held and spring back
  const springOnly = (c) => kindOf(c) === 'positions' && !!c.momentary_to && c.positions.filter((p) => !(p in c.momentary_to)).length === 1;
  async function holdSpring(pg, c, at) {
    const key = c.state_key, spring = Object.keys(c.momentary_to)[0], back = c.momentary_to[spring];
    if (at) await pg.mouse.move(at.x, at.y);
    else {
      const loc = pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"] .fl-pos .fl-big`, { hasText: spring }).first();
      if (!(await loc.count())) return `sheet: no ${spring} button`;
      await loc.scrollIntoViewIfNeeded(); const r = await loc.boundingBox();
      await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    }
    await pg.mouse.down(); await pg.waitForTimeout(at ? 800 : 400);
    const held = await sw(pg, key);
    await pg.mouse.up(); await pg.waitForTimeout(120);
    const rel = await sw(pg, key);
    return held === spring && rel === back ? '' : `held ${spring}: ${key} ${held} while held, ${rel} when let go (want ${spring} then ${back})`;
  }
  // activates element c through the cockpit (hit button, then the sheet where it has one); returns a failure text or ""
  async function activate(pg, o, c, smalls) {
    await closeAll(pg);
    const key = c.state_key, kind = kindOf(c);
    const t = await findTarget(pg, c);
    if (!t) return 'no hit button at the views of its camera';
    if (springOnly(c) && t.kind === 'one') return holdSpring(pg, c, t);
    const before = await sw(pg, key);
    await tap(pg, o, t);
    if (t.kind !== 'one') await throughChooser(pg, c);
    const s = await st(pg);
    let sheetOpen = !!(s.sheet && s.sheet.includes(c.id)) && (await pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"]`).count()) > 0;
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
      if (idx < 0) return springOnly(c) ? holdSpring(pg, c) : 'sheet: no other position button';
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

    // ---- every view of the bar: hit sizes, draw calls, a screenshot, and a tap at the centre of every visible element
    const VIEWS = await views(pg), reachAt = {};
    for (const v of VIEWS) {
      const p = viewName(v);
      await closeAll(pg);
      await view(pg, v);
      const calls = (await pg.evaluate('window.__flight.render()')).calls;
      const small = await pg.evaluate(() => window.__flight.hits().filter((h) => h.width < 43.5 || h.height < 43.5).map((h) => `${h.ids.join(',')} ${Math.round(h.width)}x${Math.round(h.height)}`));
      const n = await pg.evaluate(() => window.__flight.hits().length);
      ok(calls > 0 && calls <= 100, `${tag} view ${p}: ${calls} draw calls (<= 100)`);
      ok(n > 0 && !small.length, `${tag} view ${p}: ${n} hit buttons, all at least 44x44 ${small.slice(0, 5).join(' ')}`);
      const efp = await pg.evaluate(() => {
        window.__flight.hits();
        const L = document.querySelector('.fl-hitlayer').getBoundingClientRect(), bad = [];
        let n = 0;
        for (const r of window.__flight.rects()) {
          if (!r.visible) continue;
          const x = L.left + r.x + r.w / 2, y = L.top + r.y + r.h / 2;
          if (x < L.left + 1 || y < L.top + 1 || x > L.right - 1 || y > L.bottom - 1) continue;   // its centre is off screen
          n++;
          const el = document.elementFromPoint(x, y), hb = el && el.closest('.fl-hit');
          if (!hb || !hb.dataset.ids.split(' ').includes(r.id)) bad.push(`${r.id} -> ${hb ? hb.dataset.ids.split(' ').slice(0, 3).join(',') : el ? (el.className || el.tagName) : 'nothing'}`);
        }
        return { n, bad };
      });
      ok(efp.n > 0 && !efp.bad.length, `${tag} view ${p}: a tap at the centre of each of its ${efp.n} visible elements lands on a button that holds it ${efp.bad.slice(0, 6).join('; ')}`);
      reachAt[p] = await pg.evaluate(() => window.__flight.hits().flatMap((h) => h.ids));
      await pg.waitForTimeout(150);
      await pg.screenshot({ path: path.join(SHOTS, `${tag}-${p}.png`) });
      const pressed = await pg.evaluate(() => [...document.querySelectorAll('.fl-presets [aria-pressed="true"]')].map((b) => `${b.dataset.preset}/${b.dataset.part}`));
      ok(same(pressed, [`${v.preset}/${v.part}`]), `${tag} view ${p}: its button is the pressed one ${JSON.stringify(pressed)}`);
    }
    {   // no operable element needs __flight.focus: each has a hit button at a view of its own camera, or at one derived from it
      const need = ROWS.filter((c) => operable(c) && (!c.variant || c.variant === '2023+'))
        .filter((c) => !VIEWS.filter((v) => v.preset === c.camera || v.of === c.camera).some((v) => (reachAt[viewName(v)] || []).includes(c.id))).map((c) => `${c.id}@${c.camera}`);
      ok(!need.length, `${tag} 2023+: no operable element needs __flight.focus (${need.length}: ${need.join(' ')}); views ${VIEWS.map((v) => `${viewName(v)} «${v.label}»`).join(', ')}`);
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

    // A gesture on a hit button (a long press, a drag, a hold) needs the element's own button. Where the element shares a group
    // button at every view of its camera at this size (its neighbours are too close to it there), the user makes the same
    // gesture on its row of the sheet that the group button opens (the picker that lists it): checked that way, and counted.
    const viaSheet = [];
    async function openSheetOf(pg, c) {
      await closeAll(pg);
      const t = await findTarget(pg, c);
      if (!t) return false;
      await tap(pg, o, t);
      if (t.kind !== 'one') await throughChooser(pg, c);
      return (await pg.locator(`.fl-sheet .fl-sec[data-id="${c.id}"]`).count()) > 0;
    }
    async function pressOn(pg, loc, ms) {
      await loc.scrollIntoViewIfNeeded(); const r = await loc.boundingBox();
      await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await pg.mouse.down(); await pg.waitForTimeout(ms);
    }
    // ---- spring positions by a long press on the hit button (the switch springs back when let go)
    for (const id of ['stby_batt', 'elt', 'ignition']) {
      const c = byId.get(id), spring = Object.keys(c.momentary_to)[0], back = c.momentary_to[spring];
      await closeAll(pg);
      const t = await findTarget(pg, c, { one: true });
      if (!t) {
        const open = await openSheetOf(pg, c), loc = pg.locator(`.fl-sheet .fl-sec[data-id="${id}"] .fl-pos .fl-big`, { hasText: spring });
        if (!open || !(await loc.count())) { ok(false, `${tag} long press ${id}: no single hit button, and no ${spring} button in a sheet`); continue; }
        await pressOn(pg, loc.first(), 400);
        const held = await sw(pg, c.state_key);
        await pg.mouse.up(); await pg.waitForTimeout(120);
        const rel = await sw(pg, c.state_key);
        viaSheet.push(`long press ${id}`);
        ok(held === spring && rel === back, `${tag} long press ${id} (it shares a group button at this size: on its sheet's ${spring} button): ${held} while held, ${rel} when let go (want ${spring} then ${back})`);
        continue;
      }
      await pg.mouse.move(t.x, t.y); await pg.mouse.down(); await pg.waitForTimeout(800);
      const held = await sw(pg, c.state_key);
      await pg.mouse.up(); await pg.waitForTimeout(120);
      const rel = await sw(pg, c.state_key), card = (await st(pg)).card;
      ok(held === spring && rel === back && card === id, `${tag} long press ${id}: ${held} while held, ${rel} when let go (want ${spring} then ${back}), card shown`);
    }
    // ---- a knob turned by a vertical drag (up = more)
    {
      await closeAll(pg);
      const c = byId.get('trim'), t = await findTarget(pg, c, { one: true }), before = await sw(pg, 'ctl.trim');
      if (t) {
        await pg.mouse.move(t.x, t.y); await pg.mouse.down(); for (let i = 1; i <= 6; i++) { await pg.mouse.move(t.x, t.y - i * 10); await pg.waitForTimeout(16); } await pg.mouse.up(); await pg.waitForTimeout(100);
        const after = await sw(pg, 'ctl.trim'), s = await st(pg);
        ok(after > before && !s.sheet, `${tag} trim wheel: a drag up turns it (${before} -> ${after}) and opens no sheet`);
      } else {
        const open = await openSheetOf(pg, c), b0 = await sw(pg, 'ctl.trim');
        if (open) await sheetClick(pg, 'trim', '.fl-step', 1);
        const after = await sw(pg, 'ctl.trim');
        viaSheet.push('trim drag');
        ok(open && after > b0, `${tag} trim wheel (it shares a group button at this size: its sheet's + step) ${b0} -> ${after}`);
      }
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

    // ---- the keys on the wheel and the hand microphone: held from their own hit button (the yoke view, a near view of the wheels)
    for (const id of ['ptt', 'ap_disc', 'hand_mic']) {
      await closeAll(pg);
      const c = byId.get(id), t = await findTarget(pg, c, { one: true });
      if (!t) {
        const open = await openSheetOf(pg, c), loc = pg.locator(`.fl-sheet .fl-sec[data-id="${id}"] .fl-press`);
        if (!open || !(await loc.count())) { ok(false, `${tag} hold ${id}: no single hit button, and no hold button in a sheet`); continue; }
        await pressOn(pg, loc.first(), 300);
        const held = await pg.evaluate((k) => window.__flight.sys.held(k), c.state_key);
        await pg.mouse.up(); await pg.waitForTimeout(120);
        const rel = await pg.evaluate((k) => window.__flight.sys.held(k), c.state_key);
        viaSheet.push(`hold ${id}`);
        ok(held && !rel, `${tag} hold ${id} (it shares a group button at this size: its sheet's hold button): held while pressed (${held}), let go after (${!rel})`);
        continue;
      }
      await pg.mouse.move(t.x, t.y); await pg.mouse.down(); await pg.waitForTimeout(300);
      const held = await pg.evaluate((k) => window.__flight.sys.held(k), c.state_key);
      await pg.mouse.up(); await pg.waitForTimeout(120);
      const rel = await pg.evaluate((k) => window.__flight.sys.held(k), c.state_key);
      ok(held && !rel, `${tag} hold ${id} from its hit button at view ${viewName(t.view)}: held while pressed (${held}), let go after (${!rel})`);
    }
    console.log(`note ${tag}: gestures made on a sheet because the element shares a group button at every view of its camera here: ${viaSheet.length ? viaSheet.join(', ') : 'none'}`);
    // ---- and from the yokes' sheet: PTT and A/P TRIM DISC have their own hold buttons there
    {
      await closeAll(pg);
      const y = byId.get('yoke'), t = await findTarget(pg, y);
      if (t) { await tap(pg, o, t); if (t.kind !== 'one') await throughChooser(pg, y); }
      const s = await st(pg), res = [];
      for (const id of ['ap_disc', 'ptt']) {
        const loc = pg.locator(`.fl-sheet .fl-sec[data-id="${id}"] .fl-press`);
        if (!(await loc.count())) { res.push(`${id}: not in the sheet`); continue; }
        await loc.scrollIntoViewIfNeeded(); const r = await loc.boundingBox();
        await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await pg.mouse.down(); await pg.waitForTimeout(200);
        const held = await pg.evaluate((k) => window.__flight.sys.held(k), byId.get(id).state_key);
        await pg.mouse.up(); await pg.waitForTimeout(100);
        const rel = await pg.evaluate((k) => window.__flight.sys.held(k), byId.get(id).state_key);
        if (!held || rel) res.push(`${id}: held ${held}, after ${rel}`);
      }
      ok(t && s.sheet && s.sheet.includes('yoke') && !res.length, `${tag} the yokes' sheet holds A/P TRIM DISC and PTT, each held while pressed ${JSON.stringify(s.sheet)} ${res.join('; ')}`);
      await closeAll(pg);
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
      const ids = new Set();   // every element with a hit button at some view
      for (const v of await views(pg)) { await view(pg, v); for (const i of await pg.evaluate(() => window.__flight.hits().flatMap((h) => h.ids))) ids.add(i); }
      const sbReach = [];
      for (const id of ['sb_asi', 'sb_ai', 'sb_alt', 'sb_alt_baro']) if (ids.has(id) || (await findTarget(pg, byId.get(id)))) sbReach.push(id);
      const gi = await pg.evaluate(() => window.__flight.focus(['gi275', 'gi275_knob']));
      ok(sbReach.length === 4 && !ids.has('gi275') && !ids.has('gi275_knob') && gi === false, `${tag} 2017-2022: the three standby dials and their knob have hit buttons (${sbReach.join(' ')}), the GI 275 none`);
      const bad2 = [], smalls2 = [];
      for (const c of vr('2017-2022').filter((c) => c.variant === '2017-2022')) { const why = await activate(pg, o, c, smalls2); if (why) bad2.push(`${c.id} (${why})`); }
      for (const id of ['sb_asi', 'sb_ai', 'sb_alt']) {   // a dial's own button shows its card; a group button that holds it lists it
        await closeAll(pg); const t = await findTarget(pg, byId.get(id), { prefer: true }); if (t) await tap(pg, o, t);
        const cs = await st(pg);
        if (!t || (t.kind === 'one' ? cs.card !== id : !(cs.sheet && cs.sheet.includes(id)))) bad2.push(`${id} (${t ? t.kind : 'no button'}: card ${cs.card}, sheet ${JSON.stringify(cs.sheet)})`);
      }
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
    {   // the mode box writes classes, never style attributes (flight.css styles them)
      const qs = await pp.evaluate(() => { const e = document.querySelector('.fl-modebox .fl-qz-en'); return { styled: document.querySelectorAll('.fl-modebox [style]').length, en: !!e, align: e ? getComputedStyle(e).textAlign : '' }; });
      ok(!qs.styled && qs.en && qs.align === 'end', `subscriber quiz: no style attribute in the mode box, the English name aligned by .fl-qz-en ${JSON.stringify(qs)}`);
    }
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
      const cs = await pp.evaluate(() => { const e = document.querySelector('.fl-modebox .callout.fl-flush'); return { styled: document.querySelectorAll('.fl-modebox [style]').length, flush: e ? getComputedStyle(e).marginBlockStart : null }; });
      ok(!cs.styled && cs.flush === '0px', `subscriber checklist: no style attribute in the mode box, the notice's top margin 0 from .fl-flush ${JSON.stringify(cs)}`);
    }
    {
      // like a user: its hit button, or the sheet of the group button that holds it
      const c = byId.get(ck.s.ids[0]), why = await activate(pp, o, c, []);
      await pp.waitForTimeout(150);
      const s2 = await pp.evaluate(() => window.__flight.state().mode.check);
      ok(!why && s2.done.includes(0), `subscriber checklist: operating ${c.id} from its hit button (or its group's sheet) ticks the step ${JSON.stringify(s2.done)} ${why}`);
    }
    await closeAll(pp);
    await pp.click('.fl-mtabs [data-m="sim"]'); await pp.waitForTimeout(200);
    const sim = await pp.evaluate(() => ({ sv: window.__flight.state().mode.simView, sliders: document.querySelectorAll('.fl-modebox .sims input[type=range]').length }));
    ok(sim.sv && sim.sv.source === 'sim' && sim.sliders === 6, `subscriber simulation: the sliders and the simulated view ${JSON.stringify(sim.sv && sim.sv.air)}`);
    {   // the simulated airspeed goes through the same indicated-airspeed function as the explore view: the alternate static
        // source's table while ALT STATIC AIR is ON, 0 with the pitot blocked; the displays get it
      const r = await pp.evaluate(() => {
        const F = window.__flight, P = F.P, sv = () => F.state().mode.simView, flaps = Number(F.sys.out.flaps_deg) || 0;
        const ias0 = sv().air.ias_kt, slider = Number(document.querySelector('.fl-modebox input[data-k="ias"]').value);
        F.set('alt_static', 'ON'); const alt = sv(), want = P.kiasFromKcas(P.kcasFromKias(slider, flaps, false), flaps, true);
        F.sys.fail('pitot_blocked', true); const blk = sv(), shown = F.view();
        F.sys.fail('pitot_blocked', false); F.set('alt_static', 'OFF');
        return { slider, ias0, alt: alt.air.ias_kt, sbAlt: alt.sb.ias_kt, applied: alt.altStaticApplied, want, blk: blk.air.ias_kt, sbBlk: blk.sb.ias_kt, shown: shown.air.ias_kt };
      });
      ok(Math.abs(r.ias0 - r.slider) < 1e-6 && Math.abs(r.alt - r.want) < 1e-6 && r.alt !== r.slider && r.sbAlt === r.alt && r.applied && r.blk === 0 && r.sbBlk === 0 && r.shown === 0,
        `subscriber simulation: IAS ${r.slider} kt; ALT STATIC ON -> ${r.alt && r.alt.toFixed(2)} kt (table ${r.want && r.want.toFixed(2)}); pitot blocked -> ${r.blk} on the PFD and the standby, the displays get ${r.shown}`);
    }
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

  // ---- page details (1280x800, a visitor): the honest start card, the altimeters at the field elevation, the airspeed at a stop,
  // the toasts (Latin names in <bdi>, LOW VACUUM not told on the ramp with the engine stopped), the GYRO flag of the vacuum standby AI
  {
    const o = SIZES[2];
    const pd = await open({ ...o, paid: false });
    const card = await pd.evaluate(() => (document.querySelector('[data-enter] p') || {}).textContent || '');
    ok(/صفحات الشاشة متعددة الوظائف تعمل/.test(card) && !/قيد البناء/.test(card) && !/كل مفتاح/.test(card), `start card: says what works, the MFD pages included, and does not claim every key yet («${card}»)`);
    await pd.click('[data-enter]'); await pd.waitForFunction('window.__flight.ready', null, { timeout: 60000 });
    const elev = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/world.json'), 'utf8')).airports[0].elev_ft;
    const alt = await pd.evaluate(() => { const v = window.__flight.view(), e = window.__flight.env; return { env: e.alt_ft, oat: e.oat_c, rho: e.rho, pfd: v.air.alt_ft, sb: v.sb.alt_ft, baro: v.nav.baro_inhg, sbBaro: window.__flight.state().variant === '2023+' ? v.nav.gi275_baro_inhg : v.nav.sb_baro_inhg, ias: v.air.ias_kt, sbIas: v.sb.ias_kt }; });
    // a standard day: QNH 29.92 (the standard setting) puts the pressure altitude 1.2 ft above the field (29.92 vs 29.92126 inHg)
    ok(Math.abs(alt.env - elev) < 2 && Math.abs(alt.pfd - elev) < 0.5 && Math.abs(alt.sb - elev) < 0.5 && alt.oat < 15 && alt.rho < 1.225,
      `ramp: the altimeters (PFD ${alt.pfd.toFixed(1)}, standby ${alt.sb.toFixed(1)} ft at ${alt.baro}/${alt.sbBaro} inHg) read the field elevation ${elev} ft of data/world.json; pressure altitude ${alt.env.toFixed(1)} ft, ISA there (${alt.oat.toFixed(2)} °C, ${alt.rho.toFixed(4)} kg/m3)`);
    ok(alt.ias === 0 && alt.sbIas === 0, `ramp: the airspeed reads 0 at a stop, not the calibration table's low-speed offset (PFD ${alt.ias}, standby ${alt.sbIas})`);
    // a MutationObserver keeps every toast shown: its text and its <bdi> parts
    await pd.evaluate(() => { window.__toasts = []; const t = document.querySelector('.fl-toast'); new MutationObserver(() => { if (t.textContent) window.__toasts.push({ text: t.textContent, bdi: [...t.querySelectorAll('bdi')].map((b) => ({ t: b.textContent, dir: b.dir })), html: t.innerHTML }); }).observe(t, { childList: true, subtree: true, characterData: true }); });
    await pd.evaluate(() => { window.__flight.set('master_bat', 'ON'); }); await pd.waitForTimeout(300);
    await pd.evaluate(() => { window.__flight.set('stby_batt', 'ARM'); }); await pd.waitForTimeout(300);
    await pd.evaluate(() => { window.__flight.set('master_bat', 'OFF'); }); await pd.waitForTimeout(400);
    const t1 = await pd.evaluate(() => window.__toasts.slice());
    const last = t1[t1.length - 1] || { text: '', bdi: [] }, names = last.bdi.map((b) => b.t);
    ok(/تنبيه/.test(last.text) && names.includes('LOW VOLTS') && names.includes('STBY BAT') && last.bdi.every((b) => b.dir === 'ltr') && /تغذّي/.test(last.text),
      `toast: the standby battery's news and the annunciations in one toast, each Latin name in its own <bdi dir="ltr"> («${last.text}», ${JSON.stringify(last.bdi)})`);
    await pd.evaluate(() => { window.__flight.set('stby_batt', 'OFF'); }); await pd.waitForTimeout(300);
    // ---- review of B1+B2, seen in the page (2023+): the breakers reach the lights, the ELT lamp, the engine strip and the PFD's
    // air data and attitude; the GI 275 knob push opens its menu. Red pixels are counted on the display canvases themselves.
    {
      const f = (fn, a) => pd.evaluate(fn, a);
      const red = (n, x0, y0, x1, y1) => f(([n, x0, y0, x1, y1]) => { const d = window.__flight.displays[n].getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 230 && d[i + 1] < 90 && d[i + 2] < 90) k++; return k; }, [n, x0, y0, x1, y1]);
      const set = async (pairs, ms = 500) => { await f((p) => { for (const [id, v] of p) window.__flight.set(id, v); }, pairs); await pd.waitForTimeout(ms); };
      const shot = (n, file) => f((n) => window.__flight.displays[n].toDataURL('image/png'), n).then((u) => fs.writeFileSync(path.join(SHOTS, file), Buffer.from(u.split(',')[1], 'base64')));
      await set([['master_bat', 'ON'], ['avn_bus1', 'ON'], ['avn_bus2', 'ON'], ['dim_flood', 0.8], ['dim_panel', 0.7], ['dim_pedestal', 0.6]], 900);
      // lights: STDBY IND on ESS (stby_ind_lts), the panel and pedestal dimmers on PANEL LTS (lights.js, ق34)
      const l0 = await f(() => window.__flight.cockpit.lightLevels());
      await set([['cb_ess_stby_ind_lts', 'OUT'], ['cb_bus2_panel_lts', 'OUT']]);
      const l1 = await f(() => window.__flight.cockpit.lightLevels());
      ok(l0.stby > 0.7 && l0.panel > 0.6 && l0.ped > 0.5 && l0.lights.stby > 0 && l1.stby === 0 && l1.panel === 0 && l1.ped === 0 && l1.lights.stby === 0,
        `lights follow their breakers: STDBY IND ${l0.stby}→${l1.stby} (its light ${l0.lights.stby.toFixed(2)}→${l1.lights.stby}), panel ${l0.panel}→${l1.panel}, pedestal ${l0.ped}→${l1.ped}`);
      await set([['cb_ess_stby_ind_lts', 'IN'], ['cb_bus2_panel_lts', 'IN']], 300);
      // the ELT annunciator: lit while ON, dark at AUTO and dark without its WARN breaker (ق35)
      const eltLamp = () => f(() => { const p = (window.__flight.cockpit.parts('elt') || []).find((x) => x.kind === 'lamp' && x.role === 'elt'); return { sim: !!window.__flight.sys.out.lamps.elt, c: p && p.colour }; });
      const e0 = await eltLamp(); await set([['elt', 'ON']]); const e1 = await eltLamp();
      await set([['cb_xfeed_warn', 'OUT']]); const e2 = await eltLamp(); await set([['cb_xfeed_warn', 'IN'], ['elt', 'AUTO']]); const e3 = await eltLamp();
      ok(!e0.sim && e1.sim && !e2.sim && !e3.sim && [e0, e1, e2, e3].every((e) => Array.isArray(e.c)) && e1.c[0] > 0.5 && e0.c[0] < 0.2 && e2.c[0] < 0.2 && e3.c[0] < 0.2,
        `ELT lamp: AUTO dark, ON lit, ON without WARN dark, AUTO again dark (${JSON.stringify([e0, e1, e2, e3])})`);
      // NAV 1 ENG twins out: no engine data, a red X over every gauge of the MFD's engine strip (x < 235)
      const x0 = await red('mfd', 0, 58, 235, 736);
      await set([['cb_ess_nav1_eng', 'OUT'], ['cb_avn1_nav1_eng', 'OUT']], 900);
      const x1 = await red('mfd', 0, 58, 235, 736), ev = await f(() => window.__flight.sys.out.eis);
      await shot('mfd', 'review-mfd-eis-redx.png');
      ok(ev.valid === false && x1 > x0 + 1500, `both NAV 1 ENG out: out.eis.valid ${ev.valid}, the engine strip gets red X's (red px ${x0} → ${x1})`);
      await set([['cb_ess_nav1_eng', 'IN'], ['cb_avn1_nav1_eng', 'IN']], 300);
      // both ADC/AHRS out: red X over the PFD's airspeed, altitude, attitude and HSI (IM 3-19, 3-20)
      const p0 = await red('pfd', 0, 58, 1024, 736);
      await set([['cb_ess_adc_ahrs', 'OUT'], ['cb_avn1_adc_ahrs', 'OUT']], 900);
      const p1 = await red('pfd', 0, 58, 1024, 736), asiX = await red('pfd', 156, 120, 246, 480), hsiX = await red('pfd', 392, 494, 632, 734);
      await shot('pfd', 'review-pfd-adc-ahrs-redx.png');
      ok(p1 > p0 + 3000 && asiX > 300 && hsiX > 300, `both ADC/AHRS out: the PFD shows red X's (red px ${p0} → ${p1}; airspeed ${asiX}, HSI ${hsiX})`);
      await set([['cb_ess_adc_ahrs', 'IN'], ['cb_avn1_adc_ahrs', 'IN']], 600);
      const p2 = await red('pfd', 0, 58, 1024, 736);
      ok(p2 < p0 + 200, `ADC/AHRS back: the red X's go (red px ${p2})`);
      // the GI 275 knob push: its menu, then BARO UNITS switches to hPa and closes it (ق36)
      const g0 = await f(() => ({ v: window.__flight.view().nav.gi275, u: window.__flight.displays.gi275.toDataURL() }));
      await f(() => window.__flight.press('gi275_knob')); await pd.waitForTimeout(500);
      const g1 = await f(() => ({ v: window.__flight.view().nav.gi275, u: window.__flight.displays.gi275.toDataURL() }));
      await shot('gi275', 'review-gi275-menu.png');
      await f(() => window.__flight.press('gi275_knob')); await pd.waitForTimeout(400);
      const g2 = await f(() => window.__flight.view().nav.gi275);
      ok(g0.v && !g0.v.menu && g1.v.menu && g1.v.menu.items[0] === 'BARO UNITS' && g1.u !== g0.u && !g2.menu && g2.unit === 'HPA',
        `GI 275 knob push: the menu opens (drawn: ${g1.u !== g0.u}), a second push picks BARO UNITS → ${g2.unit} and closes it`);
      await f(() => { window.__flight.press('gi275_knob'); window.__flight.press('gi275_knob'); }); await pd.waitForTimeout(200);
      await set([['dim_flood', 0], ['dim_panel', 0], ['dim_pedestal', 0], ['avn_bus1', 'OFF'], ['avn_bus2', 'OFF'], ['master_bat', 'OFF']], 300);
      const back = await f(() => window.__flight.view().nav.gi275.unit);
      ok(back === 'IN', `GI 275 back to inches (${back})`);
    }
    // ---- review of B3+B4, seen in the page (2023+): the traffic map's joystick steps its ring pairs and the PFD flight plan's
    // first small-knob click opens an entry, both visible on the display canvases (a hash of the pixels of the area)
    {
      const f = (fn, a) => pd.evaluate(fn, a);
      const hash = (n, x0, y0, x1, y1) => f(([n, x0, y0, x1, y1]) => { const d = window.__flight.displays[n].getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data; let h = 0; for (let i = 0; i < d.length; i++) h = (Math.imul(h, 31) + d[i]) >>> 0; return h; }, [n, x0, y0, x1, y1]);
      const shot = (n, file) => f((n) => window.__flight.displays[n].toDataURL('image/png'), n).then((u) => fs.writeFileSync(path.join(SHOTS, file), Buffer.from(u.split(',')[1], 'base64')));
      const av = () => f(() => window.__flight.sys.out.av);
      await f(() => { for (const id of ['master_bat', 'avn_bus1', 'avn_bus2']) window.__flight.set(id, 'ON'); });
      await pd.waitForFunction(() => { const a = window.__flight.sys.out.av; return a && a.mfd.phase !== 'boot' && a.pfd.phase !== 'boot' && a.mfd.phase !== 'off'; }, null, { timeout: 15000 });
      if ((await av()).mfd.phase === 'powerup') { await f(() => window.__flight.press('mfd_ent')); }
      await pd.waitForFunction(() => window.__flight.sys.out.av.mfd.page.id === 'nav_map', null, { timeout: 5000 });
      await f(() => window.__flight.turn('mfd_fms_inner', 1)); await pd.waitForTimeout(500);
      const a0 = await av(), t0 = await hash('mfd', 235, 84, 1024, 736);
      await f(() => window.__flight.turn('mfd_joystick', 1)); await pd.waitForTimeout(500);
      const a1 = await av(), t1 = await hash('mfd', 235, 84, 1024, 736);
      await shot('mfd', 'review-b4-traffic-rings.png');
      ok(a0.mfd.page.id === 'traffic_map' && JSON.stringify(a0.mfd.page.traffic.rings_nm) === '[2,6]' && JSON.stringify(a1.mfd.page.traffic.rings_nm) === '[6,12]' && t1 !== t0 && a1.mfd.map.range_nm === a0.mfd.map.range_nm,
        `traffic map: the joystick steps the rings ${JSON.stringify(a0.mfd.page.traffic.rings_nm)} → ${JSON.stringify(a1.mfd.page.traffic.rings_nm)} and the page is redrawn (${t0} → ${t1}); the navigation map's range stays ${a1.mfd.map.range_nm}`);
      await f(() => { window.__flight.turn('mfd_joystick', -1); window.__flight.turn('mfd_fms_inner', -1); });
      // the PFD flight plan window, empty plan: the first small-knob click (CRG p36)
      await f(() => window.__flight.press('fpl')); await pd.waitForTimeout(500);
      const w0 = (await av()).pfd.window, h0 = await hash('pfd', 770, 512, 1020, 696);
      await f(() => window.__flight.turn('fms_inner', 1)); await pd.waitForTimeout(500);
      const w1 = (await av()).pfd.window, h1 = await hash('pfd', 770, 512, 1020, 696);
      await shot('pfd', 'review-b3-fpl-entry.png');
      ok(w0 && w0.kind === 'fpl' && !w0.legs.length && !w0.ins && w1.ins && w1.ins.stage === 'ident' && h1 !== h0,
        `PFD flight plan, empty plan: the first small-knob click opens a blank entry and the window is redrawn (${h0} → ${h1})`);
      await f(() => { window.__flight.press('clr'); window.__flight.press('fpl'); }); await pd.waitForTimeout(200);
      const w2 = (await av()).pfd.window;
      ok(!w2, `the flight plan window closes (${JSON.stringify(w2 && w2.kind)})`);
      await f(() => { for (const id of ['avn_bus1', 'avn_bus2', 'master_bat']) window.__flight.set(id, 'OFF'); }); await pd.waitForTimeout(300);
    }
    // 2017-2022 on the ramp, the engine stopped: the GYRO flag shows (vacuum 0)
    await pd.selectOption('.fl-bar [data-var]', '2017-2022'); await pd.waitForTimeout(200);
    const fl = await pd.evaluate(() => { const v = window.__flight.view(); return { flag: v.sb.aiFlag, vac: v.vac_inhg, at: window.__flight.P.v('sys.gyro_flag_vac_inhg') }; });
    ok(fl.flag === true && fl.vac < fl.at, `2017-2022 engine stopped: the vacuum standby AI shows its GYRO flag (vacuum ${fl.vac} < ${fl.at} in.hg)`);
    // a running engine (the same sim code in Node, its state restored here), then the mixture to cut-off on the ramp
    const { pathToFileURL } = require('url');
    const { makeParams } = await import(pathToFileURL(path.join(ROOT, 'sim/params.js')).href);
    const { createSystems } = await import(pathToFileURL(path.join(ROOT, 'sim/systems.js')).href);
    const VALUES = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/c172s-training-values.json'), 'utf8'));
    const env = await pd.evaluate(() => window.__flight.env);
    const ns = createSystems(makeParams(VALUES), { controls: CONTROLS, variant: '2017-2022', seed: 1, start: 'running' });
    for (let i = 0; i < 240; i++) ns.step(1 / 120, env);
    ns.set('throttle', 0); for (let i = 0; i < 120 * 4; i++) ns.step(1 / 120, env);
    const run = await pd.evaluate((snap) => { window.__flight.sys.restore(snap); window.__toasts.length = 0; const o = window.__flight.sys.out; return { running: o.eng.running, vac: o.vac_inhg, pfd: o.pwr.pfd, flag: window.__flight.view().sb.aiFlag }; }, ns.serialize());
    ok(run.running && run.pfd && run.vac >= 3.5 && run.flag === false, `2017-2022 engine running at idle: vacuum ${run.vac && run.vac.toFixed(2)} in.hg, no GYRO flag ${JSON.stringify(run)}`);
    await pd.evaluate(() => { window.__flight.set('mixture', 0); });
    await pd.waitForFunction(() => window.__flight.sys.out.annun.includes('OIL PRESSURE'), null, { timeout: 20000 });
    await pd.waitForTimeout(200);
    const t2 = await pd.evaluate(() => ({ toasts: window.__toasts.map((x) => x.text), annun: window.__flight.view().annun, running: window.__flight.sys.out.eng.running, flag: window.__flight.view().sb.aiFlag }));
    ok(!t2.running && t2.annun.includes('LOW VACUUM') && t2.flag && t2.toasts.some((x) => /OIL PRESSURE/.test(x)) && !t2.toasts.some((x) => /LOW VACUUM/.test(x)),
      `ramp shutdown: LOW VACUUM stays on the PFD and the GYRO flag shows, but no toast tells it (toasts ${JSON.stringify(t2.toasts)}, annunciations ${JSON.stringify(t2.annun)})`);
    ok(!pd._errs.length, `page details: no console or page error ${pd._errs.slice(0, 3).join(' | ')}`);
    await pd.context().close();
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
