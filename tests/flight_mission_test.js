// The missions on /c172/flight/ in Chromium (SwiftShader): Phase 6, core 1 (docs/flight-contract.md «Phase 6, core (mission
// screens)», decisions ق170–ق176). A subscriber (stubbed /api/auth/me) at 1280x800 with the mouse, and a phone on its side
// (844x390, touch); a visitor at 1280x800. The paid texts are stubbed with placeholder words (never the real ones):
//   - the page alone (?solo=1): the start screen's cards «القمرة», «المهمات», «رحلة كاملة», «تشغيل من الصفر», «دفتر الطيار»,
//     «طيران حر» in that order; no /api/cockpit/1 on the start screen
//   - the ladder (#missions): every graded mission, only the first open on an empty logbook; the browser's back button
//   - the briefing (#mission-m0_walkaround): the stubbed goal, three criteria with Latin numbers in <bdi>, the wind, QNH and the
//     time of day, the aid levels (44 px), «ابدأ»; the aid level chosen is the settings' (birjis-flight-settings)
//   - mission 0 in play (#play-m0_walkaround): the walk-around opens by itself on the exterior view; done point by point through
//     its own cards (the covers off, the defect put right) and ended: the pilot boards, the mission ends, the debrief opens over
//     the screen (modal): «كيف كان طيرانك؟» first, then the grade, the criteria and the stubbed tip; the logbook has the entry;
//     «أعد» = the next attempt on the same page (no reload); «خروج» = back to the briefing; mission 1 is open on the ladder
//   - mission 1 in play: the top bar (the phase, the item, «خذني إليه»), the mission's lists in the drawer ticking by hand, «خذني إليه» = the
//     item's card and an aid counted, the coach's hint after the item has waited (game.coach.item_wait_s, the stubbed line)
//   - a mission's crash: the crash screen, «أعد» = attempt + 1; no logbook entry for it
//   - free flight: a flight with the engine running goes into the logbook at «خروج» (mission "free")
//   - the phone on its side: the top bar clear of the yoke pad and the levers, the debrief inside the screen; turned upright and back
//     the mission goes on (no message asks to turn the phone); «التالي» opens the next briefing over the held cockpit
//   - a visitor: five locks with the link to the code box, the mission addresses stay on the start screen, __flight.mission.start opens
//     the cockpit held with the code box's link over it and plans no mission, no /api/cockpit/1, and no run of the paid game texts in the page or in any file it loaded (read from
//     content/c172/cockpit-modes.json at run time and compared, never printed)
//   Phase 6, core 2 (decisions ق177–ق179), flown by the hook test pilot (tests/lib/page_pilot.cjs: the switches by
//   __flight.set, the flight controls by __sim.input, the time by __sim.step with the page paused):
//   - every graded mission (the ladder opened by a seeded logbook summary) opens its briefing and starts at its first phase
//   - mission 0's «أعد» plants the next attempt's defect (sim/mission.js defectOf, seed 1)
//   - mission 1: the engine started from cold and dark with the real switches and levers; the checklist items tick themselves
//   - mission 5a (a final at 3 NM): a good landing, its debrief's grade and points = the mission's result, its touchdown =
//     the flight model's touchdown event, its approach speed = a KIAS the pilot saw; «أعد» without a reload; then a landing aimed
//     at the threshold: touchdown_zone fails by td_short and takes score.w_touchdown off; both in the logbook, after a reload too
//   - mission 6: the engine fails in the climb at game.mission.efato_agl_ft, the emergency list opens, the engine stops
//   - the old app's keys atlas-fly-best and birjis-xp (seeded) show as the old app's rows and stay byte-identical; a corrupt
//     birjis-flight-log is ignored (a mission's grade still goes into the summary) and never written over, after a reload too
//   Phase 7, robustness (ق205–ق206; MISSION_ONLY=robust runs this block alone), at 844x390:
//   - site storage blocked (localStorage throws): the start page with its cards, a free flight, and the note that it was not saved
//   - storage full (setItem throws): a free flight not saved is told at «أعد» (a toast) and at «خروج» (a note in the window), and a
//     mission's debrief says so
//   - the 3D context lost in a mission and in a free flight: the message in the window on the screen the player lands on, and
//     «أعد المحاولة» opens the same mission (its attempt) or the same start; the same for a deep link while there is no WebGL
//   - every page: no console error, no page error, no request to another host
// Frame times under SwiftShader are not GPU numbers. Stubs: /api/auth/me, /api/progress, /api/cockpit/1.
// usage: node tests/flight_mission_test.js  (FLIGHT_SHOTS=<dir> keeps the shots; run it under flock with the other browser tests)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const PP = require('./lib/page_pilot.cjs');
const { placeholderModes } = require('./lib/flight_stubs.cjs');
const { SOLO, reveal } = require('./lib/ck_page.cjs');

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-mission-shots');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
const VISITOR = { user: null, config: {} };
const MISSIONS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/missions.json'), 'utf8'));
const GRADED = MISSIONS.missions.filter((m) => m.graded !== false);
// placeholder paid texts (the real ones live only behind /api/cockpit/1): the same keys, words of no meaning
const MODES = (() => {
  const st = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/checklists.json'), 'utf8'));
  const mfd = { chk_poh_en: 'Placeholder notice', chk_poh_ar: 'تنبيه تجريبي', groups: {}, lists: {}, lines: {} };
  for (const g of st.groups) { mfd.groups[g.id] = { chk_grp_en: g.id, chk_grp_ar: 'مجموعة تجريبية' }; for (const l of g.lists) { mfd.lists[l.id] = { chk_list_en: l.id.replace(/_/g, ' '), chk_list_ar: `قائمة تجريبية ${l.id}` }; for (const it of l.items) mfd.lines[it.id] = { chk_line_en: it.id.replace(/_/g, ' '), chk_line_ar: 'بند تجريبي', chk_act_en: 'check', chk_act_ar: 'افحص' }; } }
  const fg = { note: 'placeholder', missions: {}, coach: {} };
  for (const m of MISSIONS.missions) fg.missions[m.id] = { fg_brief_ar: 'هدف تجريبي للمهمة', fg_brief_en: 'Placeholder goal', fg_tip_ar: 'نصيحة تجريبية', fg_tip_en: 'Placeholder tip' };
  for (const r of ['emergency', 'stall_horn', 'vne_near', 'flap_speed', 'speed_hi', 'speed_lo', 'alt_hi', 'alt_lo', 'hdg_hi', 'hdg_lo', 'bank_hi', 'bank_lo', 'eng_hi', 'eng_lo', 'power_lo', 'agl_lo', 'item_forgotten', 'item_waiting']) fg.coach[r] = { fg_line_ar: `سطر مدرّب تجريبي ${r}`, fg_line_en: `Placeholder line ${r}` };
  return { mfd_checklists: mfd, flight_game: fg };
})();
const oks = [], fails = [];
const ok = (c, m) => (c ? oks : fails).push(m);
const DSF = Number(process.env.SHOT_DSF) || 1;
const FT = 0.3048;
const r1 = (x, k = 10) => (typeof x === 'number' ? Math.round(x * k) / k : x);
const phase0 = (m) => (typeof m.phases[0] === 'string' ? m.phases[0] : m.phases[0].id);
// runs of the paid game texts (content/c172/cockpit-modes.json, read at run time, compared, never printed): every string of 24
// characters or more of its game keys, cut at the radio templates' slots. Three checklist texts are word for word public ones too
// (two control names and a phrase of a control's card), in content/c172/cockpit.json: named here by their keys, and only while that
// public file really has them (ق219). A new one is not let through: it fails until somebody has looked at it
const PUBLIC_TOO = ['mfd_checklists.lines.pc_alt_static.chk_line_ar', 'mfd_checklists.lines.bs_stby_test.chk_line_ar', 'mfd_checklists.lines.ru_controls.chk_act_ar'];
function paidRuns() {
  const J = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/c172/cockpit-modes.json'), 'utf8')), pub = fs.readFileSync(path.join(ROOT, 'content/c172/cockpit.json'), 'utf8');
  const out = new Set(), free = new Set();
  const walk = (o, at) => {
    if (typeof o === 'string') for (const piece of o.split(/\{[^}]*\}/)) { const t = piece.trim(); if (t.length >= 24) (PUBLIC_TOO.includes(at) && pub.includes(t) ? free : out).add(t); }
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (k !== 'note' && k !== 'needs_review' && k !== 'sources') walk(v, `${at}.${k}`);
  };
  for (const k of ['flight_game', 'flight_walk', 'flight_radio', 'mfd_checklists']) walk(J[k], k);
  return { runs: [...out].filter((t) => !free.has(t)), free: [...free] };   // the same words under a second key are the same words
}
// a script's text as the browser reads it: Arabic is found written as letters and as \uXXXX alike (before ق207 the bundles had the second)
const unescaped = (t) => t.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  Object.assign(MODES, await placeholderModes(ROOT));   // the walk-around's and the radio's placeholder words too
  const { defectOf } = await import(path.join(ROOT, 'sim/mission.js'));
  const LIB = PP.bundle(ROOT);
  const srv = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const U = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

  async function end() {
    await b.close(); srv.close();
    for (const m of oks) console.log('ok   ' + m);
    for (const m of fails) console.log('FAIL ' + m);
    console.log(`${oks.length} ok, ${fails.length} failed; shots in ${SHOTS}`);
    process.exit(fails.length ? 1 : 0);
  }
  async function open(o) {
    const ctx = await b.newContext({ viewport: { width: o.w, height: o.h }, isMobile: !!o.touch, hasTouch: !!o.touch, deviceScaleFactor: DSF, reducedMotion: 'reduce' });
    // keys put into localStorage before the page's first script, once (a reload keeps what the page did with them)
    if (o.init) await ctx.addInitScript((kv) => { for (const [k, v] of kv) { try { if (localStorage.getItem(k) === null && !sessionStorage.getItem('seeded:' + k)) { localStorage.setItem(k, v); sessionStorage.setItem('seeded:' + k, '1'); } } catch {} } }, o.init);
    if (o.script) await ctx.addInitScript(o.script);
    const pg = await ctx.newPage();
    pg._errs = []; pg._far = []; pg._ck = 0;
    pg.on('console', (m) => { if (m.type() === 'error') pg._errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => pg._errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    pg.on('request', (q) => { const u = q.url(); if (!u.startsWith(U) && !/^(data|blob|about):/.test(u)) pg._far.push(u.slice(0, 120)); });
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o.paid ? PAID_ME : VISITOR) }));
    await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
    await pg.route('**/api/cockpit/1', (r) => { pg._ck++; return r.fulfill({ status: o.paid ? 200 : 401, contentType: 'application/json', body: o.paid ? JSON.stringify({ modes: MODES, facts: {} }) : '{"error":"signin","section":1}' }); });
    await pg.goto(U + SOLO + (o.hash || ''));
    // an address that opens the scene (#fly-, #play-) has no start page under it
    await pg.waitForFunction('window.__flight && window.__sim && (document.querySelector(".fl-start") || window.__flight.screen !== "start")', null, { timeout: 30000 });
    return pg;
  }
  const ev = (pg, f, a) => pg.evaluate(f, a);
  const shot = (pg, name) => pg.screenshot({ path: path.join(SHOTS, name + '.png') });
  const clean = (pg, tag) => {
    ok(!pg._errs.length, `${tag}: no console or page error ${pg._errs.slice(0, 3).join(' | ')}`);
    ok(!pg._far.length, `${tag}: no request to another host ${pg._far.slice(0, 3).join(' ')}`);
  };
  const small = (pg, sel) => ev(pg, (s) => [...document.querySelectorAll(s)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 44 || r.width < 44); }).map((e) => e.textContent.trim().slice(0, 20)), sel);
  const CTL = '.fl-ctl-yoke, .fl-ctl-levers, .fl-ctl-rudrow';
  // the mission stack (top bar, chip, coach) inside the stage and over none of the flight controls' overlay parts
  async function layout(pg, tag, when) {
    const lay = await ev(pg, (CTL) => {
      const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
      const hit = (a, c) => a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b;
      const top = document.querySelector('.fl-mstack'), stage = document.querySelector('.fl-stage');
      const others = [...document.querySelectorAll(CTL)].filter((e) => e.getBoundingClientRect().width > 0);
      const t = R(top), s = R(stage);
      return { top: t, inStage: t.l >= s.l && t.r <= s.r && t.t >= s.t && t.b <= s.b, overlaps: others.filter((e) => hit(t, R(e))).map((e) => e.className), n: others.length };
    }, CTL);
    ok(lay.inStage && !lay.overlaps.length && lay.top.h > 0 && lay.n >= 3, `${tag} ${when}: the mission stack (${Math.round(lay.top.w)}x${Math.round(lay.top.h)} at ${Math.round(lay.top.l)},${Math.round(lay.top.t)}) inside the stage, over none of the ${lay.n} flight controls: ${lay.overlaps.join(', ') || 'none'}`);
  }
  // a screen of the start page (#missions, #mission-<id>, #logbook) shows from its top: its back link and heading below the sticky
  // header, inside the window. The same screen over the cockpit (.fl-over): below the box's own head
  async function seen(pg, tag, what) {
    const v = await ev(pg, () => {
      const over = document.querySelector('.fl-over:not([hidden])'), top = document.querySelector(over ? '.fl-over-head' : '.top'), hb = top ? top.getBoundingClientRect().bottom : 0;
      const back = over ? null : document.querySelector('.fl-sub-nav a'), h = document.querySelector(over ? '.fl-over-body h2, .fl-over-body h3' : '.fl-start h2');
      const r = (e) => (e ? e.getBoundingClientRect() : null), b = r(back), hr = r(h);
      return { hb: Math.round(hb), back: b && Math.round(b.top), h: hr && Math.round(hr.top), hbot: hr && Math.round(hr.bottom), vh: innerHeight,
        ok: (!!b || !!over) && !!hr && (!b || b.top >= hb - 1) && hr.top >= hb - 1 && hr.bottom <= innerHeight };
    });
    ok(v.ok, `${tag} ${what} shows from its top: header ends at ${v.hb}, back link at ${v.back}, heading ${v.h}–${v.hbot} (window ${v.vh})`);
  }
  // the start cards: none stretched far past its words beside a taller one (free flight, with its seven starts, has its own row)
  async function cards(pg, tag) {
    const c = await ev(pg, () => [...document.querySelectorAll('.fl-cards > .card')].map((e) => { const r = e.getBoundingClientRect(), last = Math.max(...[...e.children].map((x) => x.getBoundingClientRect().bottom)); return { t: e.querySelector('h3').textContent, w: Math.round(r.width), empty: Math.round(r.bottom - last - parseFloat(getComputedStyle(e).paddingBottom)) }; }));
    ok(c.length === 6 && c.every((x) => x.empty < 120) && c[5].w >= 1.9 * c[0].w, `${tag} the start cards' empty room under their words: ${c.map((x) => x.empty).join(', ')} px; free flight ${c[5].w} px wide, the others ${c[0].w}`);
  }
  // a heading that took the focus by script shows no ring (ق203); the control the next Tab lands on does
  async function noRing(pg, tag, what) {
    const f = await ev(pg, () => { const e = document.activeElement, c = getComputedStyle(e); return { tag: e.tagName, id: e.id, ring: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 }; });
    ok(/^H[23]$/.test(f.tag) && !f.ring, `${tag} ${what}: the focus on ${f.tag}${f.id ? '#' + f.id : ''}, a ring on it ${f.ring}`);
    await pg.keyboard.press('Tab');
    const n = await ev(pg, () => { const e = document.activeElement, c = getComputedStyle(e); return { tag: e.tagName, ring: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 }; });
    ok(/^(A|BUTTON|INPUT)$/.test(n.tag) && n.ring, `${tag} ${what}: the next Tab on ${n.tag}, a ring on it ${n.ring}`);
  }
  // a toast in a mission over none of the flight controls' overlay parts
  async function toastClear(pg, tag, when) {
    const t = await ev(pg, (CTL) => {
      const el = document.querySelector('.fl-toast[data-on]');
      if (!el || !el.getBoundingClientRect().width) return { on: false };
      const R = (e) => e.getBoundingClientRect(), a = R(el);
      const hit = (c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
      const over = [...document.querySelectorAll(CTL)].filter((e) => R(e).width > 0 && hit(R(e))).map((e) => e.className);
      return { on: true, w: Math.round(a.width), l: Math.round(a.left), over };
    }, CTL);
    ok(t.on && !t.over.length, `${tag} ${when}: the toast (${t.on ? t.w + ' px at ' + t.l : 'not shown'}) over none of the flight controls: ${(t.over || []).join(', ') || 'none'}`);
  }
  // the hook test pilot in the page (tests/lib/page_pilot.cjs) for a mission started paused: inject(pg, plan) puts it in,
  // fly(pg, stop, max) runs it 5 s at a time (stop(r) true or the mission over), with the mission's events collected
  async function inject(pg, plan) {
    if (!(await ev(pg, () => !!window.__pilotLib))) await pg.addScriptTag({ content: LIB });
    const C = await PP.config(ROOT, plan);
    return ev(pg, `(${PP.script})(${JSON.stringify(C)})`);
  }
  async function fly(pg, stop, max = 200) {
    let r = null;
    const evs = [];
    for (let i = 0; i < max; i++) {
      r = await ev(pg, () => window.__mpilot.run(150));
      evs.push(...(await ev(pg, () => window.__flight.mission.events())));
      if (r.done || (stop && stop(r))) break;
    }
    return { r, evs };
  }
  // the mission's walk-around done through its own cards: every point opened; a cover or the defect there is acted on, else «سليم»
  async function walkAll(pg) {
    const pts = await ev(pg, () => window.__flight.walk.state().points.map((p) => ({ id: p.id, present: p.present })));
    for (const p of pts) {
      await ev(pg, (id) => window.__flight.walk.openCard(id), p.id);
      if (p.present.length) for (const it of p.present) await pg.click(`.fl-walk-card [data-wact="${it}"]`);
      else await pg.click('.fl-walk-card [data-wv="ok"]');
    }
    return pts;
  }

  // ================================================================ storage blocked, storage full, the 3D context lost (ق205–ق206)
  {
    const flying = (pg) => pg.waitForFunction('window.__flight.ready && window.__flight.screen === "flight"', null, { timeout: 60000 });
    const ground = (pg) => pg.waitForFunction('window.__flight.screen === "start"', null, { timeout: 30000 });
    // a note of the start page: its words, and whether the whole of it is in the window under the sticky header
    const note = (pg, sel) => ev(pg, (q) => {
      const e = document.querySelector('.fl-start ' + q); if (!e) return { text: null, seen: false };
      const r = e.getBoundingClientRect(), top = document.querySelector('.top'), hb = top ? top.getBoundingClientRect().bottom : 0;
      return { text: e.textContent.trim(), role: e.getAttribute('role'), seen: r.height > 0 && r.top >= hb - 1 && r.bottom <= innerHeight + 1, y: Math.round(r.top) };
    }, sel);
    const NOT_SAVED = /تعذّر حفظ الرحلة في دفتر الطيار/;
    // a free flight on the 3 NM final by a real click, 10 s of it
    const final = async (pg) => { await pg.click('[data-fly="final"]'); await flying(pg); await ev(pg, () => { window.__sim.pause(); window.__sim.step(1200); }); };
    const lose = async (pg) => { await ev(pg, () => window.__flight.renderer.getContext().getExtension('WEBGL_lose_context').loseContext()); await ground(pg); await pg.waitForTimeout(300); };
    const block = async (tag, o, f) => { let pg = null; try { pg = await open({ w: 844, h: 390, paid: true, ...o }); await f(pg, tag); clean(pg, tag); } catch (e) { ok(false, `${tag}: ${String(e).split('\n')[0].slice(0, 200)}`); } if (pg) await pg.context().close(); };

    await block('storage blocked', { script: "Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } })" }, async (pg, tag) => {
      await pg.waitForSelector('[data-fly="final"]', { timeout: 30000 });
      ok(await ev(pg, () => document.querySelectorAll('.fl-cards > .card').length === 6), `${tag}: the start page with its six cards`);
      await final(pg);
      await pg.click('[data-leave]'); await ground(pg); await pg.waitForTimeout(300);
      const n = await note(pg, '.fl-log-warn');
      ok(NOT_SAVED.test(n.text || '') && n.seen, `${tag}: after a free flight «${n.text}», in the window ${n.seen}`);
    });

    await block('storage full', { script: "Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }" }, async (pg, tag) => {
      await pg.waitForSelector('[data-fly="final"]', { timeout: 30000 });
      await final(pg);
      await ev(pg, () => window.__sim.setState({ agl_ft: 30, roll: 80, kias: 90 })); await ev(pg, () => window.__sim.resume());
      await pg.waitForFunction('window.__flight.state().fly.crash', null, { timeout: 60000 });
      await pg.click('.fl-crash [data-again]');
      const t = await ev(pg, () => { const e = document.querySelector('.fl-toast[data-on]'); return e ? e.textContent : null; });
      ok(NOT_SAVED.test(t || ''), `${tag}: «أعد» of a free flight tells «${t}»`);
      await pg.click('[data-leave]'); await ground(pg); await pg.waitForTimeout(300);
      const n = await note(pg, '.fl-log-warn'), k = await ev(pg, () => window.__flight.mission.logbook().summary.total.n);
      ok(k === 0 && NOT_SAVED.test(n.text || '') && n.role === 'alert' && n.seen, `${tag}: «خروج», logbook ${k}: «${n.text}», in the window ${n.seen} (at ${n.y})`);
      await shot(pg, 'm-notsaved-844x390');
      await pg.click('[data-card="logbook"] a[href="#logbook"]');
      ok((await note(pg, '.fl-log-warn')).text === null, `${tag}: the note goes with the next screen`);
      await ev(pg, () => window.__flight.mission.start('m0_walkaround')); await flying(pg);
      await pg.waitForFunction('window.__flight.walk && window.__flight.walk.isOpen', null, { timeout: 60000 });
      await ev(pg, () => { const M = window.__flight.mission; for (const p of M.state().walk.points) { const seen = M.walk(p).find((e) => e.kind === 'walk_seen'); for (const it of (seen && seen.items) || []) M.fix(it); } M.board(); });
      await pg.waitForFunction('window.__flight.mission.debrief()', null, { timeout: 30000 });
      await pg.click('.fl-debrief [data-self="good"]');
      const d = await ev(pg, () => { const e = document.querySelector('.fl-debrief .fl-db-log'); return { text: e && e.textContent, warn: !!e && e.classList.contains('fl-log-warn'), saved: window.__flight.mission.debrief().saved }; });
      ok(!d.saved.ok && d.warn && NOT_SAVED.test(d.text || ''), `${tag}: a mission's debrief says «${d.text}»`);
    });

    await block('3D lost', { hash: '#mission-m0_walkaround' }, async (pg, tag) => {
      await pg.waitForSelector('[data-go]', { timeout: 30000 });
      await ev(pg, () => window.__flight.mission.start('m0_walkaround', { attempt: 3, aids: 'none' })); await flying(pg);
      await lose(pg);
      const m = await note(pg, '.fl-nogl'), h = await ev(pg, () => location.hash);
      ok(h === '#mission-m0_walkaround' && /توقّف الرسم/.test(m.text || '') && m.role === 'alert' && m.seen, `${tag} in a mission: on ${h} «${(m.text || '').slice(0, 60)}…», in the window ${m.seen} (at ${m.y})`);
      await shot(pg, 'm-lost-mission-844x390');
      const re = await pg.$('[data-retry]');
      if (re) { await re.click(); await flying(pg).catch(() => {}); }
      const r = await ev(pg, () => ({ id: window.__flight.mission.id, att: window.__flight.mission.attempt, aids: window.__flight.mission.aids, hash: location.hash }));
      ok(r.id === 'm0_walkaround' && r.att === 3 && r.aids === 'none' && r.hash === '#play-m0_walkaround', `${tag} in a mission, «أعد المحاولة»: ${r.id} attempt ${r.att}, aids ${r.aids}, ${r.hash}`);
      await ev(pg, () => window.__flight.leave());
      ok(await ev(pg, () => !document.querySelector('.fl-nogl')), `${tag}: the message is gone after the mission opened again`);

      await ev(pg, () => { location.hash = ''; }); await pg.waitForSelector('[data-fly="final"]', { timeout: 30000 });
      await final(pg); await lose(pg);
      const f = await note(pg, '.fl-nogl'), n = await ev(pg, () => window.__flight.mission.logbook().summary.total.n);
      ok(/توقّف الرسم/.test(f.text || '') && f.seen && n === 1, `${tag} in a free flight: the message in the window ${f.seen} (at ${f.y}), the flight in the logbook (${n})`);
      await pg.click('[data-retry]'); await pg.waitForFunction('window.__flight.ready', null, { timeout: 60000 });
      const s = await ev(pg, () => ({ scr: window.__flight.screen, fly: window.__flight.state().fly && window.__flight.state().fly.start, hash: location.hash }));
      ok(s.scr === 'flight' && s.fly === 'final' && s.hash === '#fly-final', `${tag} in a free flight, «أعد المحاولة»: ${s.scr} from «${s.fly}», ${s.hash}`);
      await pg.click('[data-leave]'); await ground(pg);
      ok(await ev(pg, () => location.hash === '' && !document.querySelector('.fl-nogl')), `${tag}: «خروج» goes back to the start page, no message left`);
    });

    await block('no WebGL, then back', { hash: '#fly-final', script: "window.__gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) && !window.__glBack ? null : window.__gc.call(this, t, ...a); }" }, async (pg, tag) => {
      await pg.waitForSelector('[data-retry]', { timeout: 30000 });
      await ev(pg, () => { window.__glBack = true; });
      await pg.click('[data-retry]'); await pg.waitForFunction('window.__flight.ready', null, { timeout: 60000 });
      const s = await ev(pg, () => ({ scr: window.__flight.screen, hash: location.hash }));
      await pg.click('[data-leave]');
      const out = await ground(pg).then(() => true, () => false);
      ok(s.scr === 'flight' && s.hash === '#fly-final' && out, `${tag}: #fly-final, «أعد المحاولة» opens ${s.scr} ${s.hash}; one «خروج» leaves it: ${out}`);
    });
    if (process.env.MISSION_ONLY === 'robust') return end();
  }

  // ================================================================ desktop, a subscriber
  {
    const tag = '1280x800';
    const pg = await open({ w: 1280, h: 800, paid: true });
    await pg.waitForSelector('[data-card="missions"] a[href="#missions"]', { timeout: 30000 });
    const st = await ev(pg, () => ({ cards: [...document.querySelectorAll('.fl-start .card h3')].map((h) => h.textContent.trim()), locks: document.querySelectorAll('.fl-start .locked').length, ck: 0 }));
    ok(JSON.stringify(st.cards) === JSON.stringify(['القمرة', 'المهمات', 'رحلة كاملة', 'تشغيل من الصفر', 'دفتر الطيار', 'طيران حر']) && !st.locks && pg._ck === 0,
      `${tag} start cards: ${st.cards.join(' · ')}; locks ${st.locks}; /api/cockpit/1 asked ${pg._ck} times on the start screen`);
    await shot(pg, `m-start-${tag}`);
    await cards(pg, tag);

    // ---- the ladder, by a real click
    await pg.click('[data-card="missions"] a[href="#missions"]');
    await pg.waitForSelector('.fl-ladder');
    const lad = await ev(pg, () => ({ hash: location.hash, rows: [...document.querySelectorAll('.fl-mis')].map((e) => ({ id: e.dataset.mission, open: e.tagName === 'A' })), focus: document.activeElement && document.activeElement.id }));
    ok(lad.hash === '#missions' && lad.rows.length === GRADED.length && lad.rows[0].open && lad.rows.slice(1).every((r) => !r.open) && lad.focus === 'flLadT',
      `${tag} ladder: ${lad.rows.length} missions (${GRADED.length} graded), open: ${lad.rows.filter((r) => r.open).map((r) => r.id).join(', ')}, focus #${lad.focus}`);
    ok(!(await small(pg, 'a.fl-mis')).length, `${tag} ladder rows are 44 px or more`);
    await shot(pg, `m-ladder-${tag}`);
    await seen(pg, tag, 'the ladder');
    await noRing(pg, tag, 'the ladder');

    // ---- the briefing of mission 0
    await pg.click('a.fl-mis[data-mission="m0_walkaround"]');
    await pg.waitForSelector('.fl-brief');
    await pg.waitForFunction('document.querySelector(".fl-br-goal") && !document.querySelector(".fl-br-goal").hasAttribute("data-placeholder")', null, { timeout: 15000 }).catch(() => {});
    const br = await ev(pg, () => {
      const s = document.querySelector('.fl-brief');
      return { hash: location.hash, goal: s.querySelector('.fl-br-goal').textContent, crit: [...s.querySelectorAll('.fl-br-crit li[data-crit]')].map((l) => l.dataset.crit), wx: [...s.querySelectorAll('.fl-br-wx dd')].map((d) => d.textContent),
        bdi: [...s.querySelectorAll('.fl-br-wx bdi, .fl-br-rule bdi')].every((x) => x.getAttribute('dir') === 'ltr'), aids: [...s.querySelectorAll('input[name=aids]')].map((i) => i.value + (i.checked ? '*' : '')), go: !!s.querySelector('[data-go]') };
    });
    ok(br.hash === '#mission-m0_walkaround' && br.goal === 'هدف تجريبي للمهمة' && br.crit.length === 3 && br.wx.length === 5 && /inHg/.test(br.wx[1]) && /تصعد إلى الطائرة/.test(br.wx[4]) && br.bdi && br.aids.length === 3 && br.aids.includes('all*') && br.go && pg._ck === 1,
      `${tag} briefing: goal «${br.goal}», criteria ${br.crit.join(', ')}, weather ${br.wx.join(' | ')}, aids ${br.aids.join(' ')}, /api/cockpit/1 once (${pg._ck})`);
    ok(!(await small(pg, '.fl-br-lv, .fl-brief .btn')).length, `${tag} briefing targets are 44 px or more`);
    await shot(pg, `m-brief-${tag}`);
    await seen(pg, tag, 'the briefing');
    // the browser's back button: the ladder, then the start screen; forward again to the briefing
    await pg.goBack(); await pg.waitForSelector('.fl-ladder');
    const bk1 = await ev(pg, () => location.hash);
    await pg.goBack(); await pg.waitForSelector('[data-card="missions"]');
    const bk2 = await ev(pg, () => location.hash);
    await pg.goForward(); await pg.goForward(); await pg.waitForSelector('.fl-brief');
    const fw = await ev(pg, () => location.hash);
    ok(bk1 === '#missions' && bk2 === '' && fw === '#mission-m0_walkaround', `${tag} back: ${bk1} → «${bk2}»; forward → ${fw}`);
    // the aid level chosen in the briefing is the settings' own
    await pg.click('.fl-br-lv input[value="some"]');
    const aidSet = await ev(pg, () => JSON.parse(localStorage.getItem('birjis-flight-settings') || '{}').aids);
    await pg.click('.fl-br-lv input[value="all"]');
    ok(aidSet === 'some', `${tag} the aid level goes into the settings: ${aidSet}`);

    // ---- mission 0 in play, by «ابدأ»
    await ev(pg, () => { window.__mark = 7; });
    await pg.click('[data-go]');
    await pg.waitForFunction('window.__flight.ready && window.__flight.mission.id === "m0_walkaround"', null, { timeout: 60000 });
    await pg.waitForFunction('window.__flight.walk && window.__flight.walk.isOpen', null, { timeout: 60000 }).catch(() => {});
    const p0 = await ev(pg, () => ({ hash: location.hash, st: window.__flight.mission.state(), walk: window.__flight.walk.isOpen, cam: window.__flight.state().fly.cam, own: window.__flight.walk.own(), items: window.__flight.walk.items(), attempt: window.__flight.mission.attempt, modes: document.querySelector('.fl-modesroot').hidden }));
    ok(p0.hash === '#play-m0_walkaround' && p0.st.phase === 'preflight' && p0.walk && p0.cam === 'chase' && !p0.own && p0.items.length >= 5 && p0.attempt === 1 && p0.modes,
      `${tag} m0 starts: ${p0.hash}, phase ${p0.st.phase}, walk-around open on the ${p0.cam} view, items ${p0.items.join(',')}, attempt ${p0.attempt}, the five modes hidden ${p0.modes}`);
    await shot(pg, `m-walk-${tag}`);
    // the walk-around at a person's pace: 35 s of flight time with its card over the coach's line, the cabin preflight's item (the
    // battery) waiting all along: no hint said, none counted (review P6C-2: the hint fired at 20 s, unseen, and cost the S)
    await ev(pg, () => { window.__sim.pause(); window.__sim.step(120 * 35); window.__sim.resume(); });
    await pg.waitForTimeout(300);
    const hw = await ev(pg, () => ({ walk: window.__flight.walk.isOpen, aids: window.__flight.mission.state().aids, coach: window.__flight.mission.events().filter((e) => e.kind === 'coach').map((e) => e.rule), cur: window.__flight.mission.current() }));
    ok(hw.walk && hw.aids === 0 && !hw.coach.length && !!hw.cur && hw.cur.now === false,
      `${tag} 35 s in the walk-around with the coach covered: aids ${hw.aids}, coach lines ${hw.coach.join(',') || 'none'}, the item ${hw.cur && hw.cur.item} waiting (${hw.cur && hw.cur.now})`);
    const pts = await walkAll(pg);
    const wr = await ev(pg, () => ({ res: window.__flight.walk.result(), mst: window.__flight.mission.state().walk }));
    ok(wr.res.complete && !wr.res.missed.length && wr.mst.seen.length === 5 && !wr.mst.covers.length && wr.mst.fixed,
      `${tag} the walk-around through its cards: ${pts.length} points, complete ${wr.res.complete}; the mission saw ${wr.mst.seen.join(',')}, covers left ${wr.mst.covers.length}, defect fixed ${wr.mst.fixed}`);
    await pg.click('.fl-walk [data-wend]');
    await pg.waitForFunction('window.__flight.mission.debrief() && window.__flight.mission.debrief().open', null, { timeout: 30000 });
    const d0 = await ev(pg, () => ({ d: window.__flight.mission.debrief(), focus: document.activeElement && document.activeElement.id, paused: window.__flight.state().fly.paused, inert: [...document.querySelector('.fl-app').children].filter((c) => !c.inert).map((c) => c.className), self: document.querySelectorAll('.fl-debrief [data-self]').length }));
    ok(d0.d.step === 'self' && d0.self === 3 && d0.focus === 'flDbT' && d0.paused && d0.inert.length === 1 && d0.inert[0] === 'fl-debrief',
      `${tag} the debrief opens: «كيف كان طيرانك؟» with ${d0.self} answers, focus #${d0.focus}, the flight paused, not inert: ${d0.inert.join(',')}`);
    ok(!(await small(pg, '.fl-debrief .btn')).length, `${tag} debrief buttons are 44 px or more`);
    await noRing(pg, tag, 'the debrief');
    // the debrief stays modal through a resize (review P6C-1): the window through the portrait width (the rotate message at 500x800)
    // and back keeps the flight controls off and the focus in the debrief, and P (the pause key) does not start the flight under it
    await pg.setViewportSize({ width: 500, height: 800 }); await pg.waitForTimeout(700);
    await pg.setViewportSize({ width: 1280, height: 800 }); await pg.waitForTimeout(700);
    const tDb = await ev(pg, () => window.__sim.state().t);
    await pg.keyboard.press('KeyP'); await pg.waitForTimeout(800);
    const dz = await ev(pg, () => ({ ctl: document.querySelector('.fl-ctl').hidden, inDb: document.querySelector('.fl-debrief').contains(document.activeElement), act: document.activeElement ? document.activeElement.id || document.activeElement.tagName : null, t: window.__sim.state().t, paused: window.__flight.state().fly.paused, d: window.__flight.mission.debrief() }));
    ok(dz.ctl && dz.inDb && dz.t === tDb && dz.paused && dz.d.open && dz.d.step === 'self',
      `${tag} the debrief through a resize to 500x800 and back, then P: the flight controls hidden ${dz.ctl}, focus ${dz.act} in the debrief ${dz.inDb}, the flight still stopped (t ${r1(tDb, 1000)} → ${r1(dz.t, 1000)}, paused ${dz.paused})`);
    await shot(pg, `m-debrief-self-${tag}`);
    await pg.click('.fl-debrief [data-self="good"]');
    const d1 = await ev(pg, () => ({ d: window.__flight.mission.debrief(), tip: document.querySelector('.fl-db-tip').textContent, log: window.__flight.mission.logbook() }));
    const m0s = d1.log.summary.missions.m0_walkaround;
    ok(d1.d.step === 'result' && /^[SABC]$/.test(d1.d.grade) && d1.d.points >= 70 && d1.d.criteria.length >= 2 && /نصيحة تجريبية/.test(d1.tip) && d1.d.saved.ok && m0s && m0s.best === d1.d.grade && m0s.n === 1 && d1.d.next === 'm1_start',
      `${tag} the debrief: grade ${d1.d.grade} (${d1.d.points}), criteria ${d1.d.criteria.map((c) => c.id + ':' + c.st).join(', ')}, the tip stubbed, logbook best ${m0s && m0s.best} n ${m0s && m0s.n}, next ${d1.d.next}`);
    await shot(pg, `m-debrief-${tag}`);
    // «أعد»: the next attempt on the same page
    await pg.click('.fl-debrief [data-db-again]');
    await pg.waitForTimeout(400);
    const ag = await ev(pg, () => ({ mark: window.__mark, d: window.__flight.mission.debrief(), st: window.__flight.mission.state(), attempt: window.__flight.mission.attempt, paused: window.__flight.state().fly.paused, hidden: document.querySelector('.fl-debrief').hidden }));
    ok(ag.mark === 7 && !ag.d && ag.hidden && ag.st.phase === 'preflight' && ag.attempt === 2 && !ag.paused, `${tag} «أعد» without a reload: attempt ${ag.attempt}, phase ${ag.st.phase}, running ${!ag.paused}`);
    // the next attempt plants another defect (seeded: sim/mission.js defectOf(missions, 1, attempt))
    const it2 = await ev(pg, () => window.__flight.walk.items());
    const d1x = defectOf(MISSIONS, 1, 1), d2x = defectOf(MISSIONS, 1, 2);
    ok(p0.items.includes(d1x) && it2.includes(d2x) && !it2.includes(d1x) && d1x !== d2x,
      `${tag} m0 attempt 1 planted ${d1x}, attempt 2 plants ${d2x} (items ${it2.join(',')})`);
    // «خروج» back to the briefing (attempt 2 now), the ladder has mission 1 open
    await pg.click('[data-leave]');
    await pg.waitForSelector('.fl-brief');
    const ex = await ev(pg, () => ({ hash: location.hash, k: document.querySelector('.fl-br-k').textContent, focus: document.activeElement && document.activeElement.hasAttribute('data-go'), screen: window.__flight.screen }));
    ok(ex.hash === '#mission-m0_walkaround' && /2/.test(ex.k) && ex.focus && ex.screen === 'start', `${tag} «خروج» → ${ex.hash} («${ex.k}»), focus on «ابدأ» ${ex.focus}`);
    await pg.click('.fl-brief a[href="#missions"]');
    await pg.waitForSelector('.fl-ladder');
    const l2 = await ev(pg, () => [...document.querySelectorAll('a.fl-mis')].map((a) => a.dataset.mission));
    ok(l2.join() === 'm0_walkaround,m1_start', `${tag} after a grade the ladder opens: ${l2.join(', ')}`);
    await pg.click('.fl-sub-nav a');
    await pg.click('[data-card="logbook"] a[href="#logbook"]');
    await pg.waitForSelector('.fl-log');
    const lb = await ev(pg, () => ({ hash: location.hash, text: document.querySelector('.fl-log').textContent }));
    ok(lb.hash === '#logbook' && /الفحص الخارجي/.test(lb.text), `${tag} the logbook screen lists the mission`);
    await shot(pg, `m-logbook-${tag}`);
    await seen(pg, tag, 'the logbook');
    if (tag === '1280x800') {   // upright on a phone the missions' names keep two or three words a line (they were one word a line); the table scrolls
      await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(300);
      const nm = await ev(pg, () => { const t = document.querySelector('.fl-log-wrap'), w = [...document.querySelectorAll('.fl-log-t tbody th')].map((e) => e.getBoundingClientRect().width); return { w: Math.round(Math.min(...w)), page: document.documentElement.scrollWidth - document.documentElement.clientWidth, in: t.getBoundingClientRect().right <= innerWidth && t.getBoundingClientRect().left >= 0 }; });
      ok(nm.w >= 120 && nm.page <= 0 && nm.in, `390x844 the logbook: the missions' column ${nm.w} px, the page scrolls sideways by ${nm.page} px`);
      await pg.setViewportSize({ width: 1280, height: 800 }); await pg.waitForTimeout(300);
    }

    // ---- mission 1: the top bar, the checklist panel, «خذني إليه», the coach
    ok(await ev(pg, () => window.__flight.mission.start('m1_start')), `${tag} __flight.mission.start("m1_start")`);
    await pg.waitForFunction('window.__flight.ready && window.__flight.mission.top() && window.__flight.mission.top().take', null, { timeout: 60000 }).catch(() => {});
    const t1 = await ev(pg, () => ({ top: window.__flight.mission.top(), cur: window.__flight.mission.current(), lists: [...document.querySelectorAll('.fl-mpanel .fl-chk-game')].map((d) => d.dataset.list), ticks: document.querySelectorAll('.fl-mpanel [data-tick]').length, phase: window.__flight.mission.state().phase }));
    ok(t1.phase === 'before_start' && /قبل/.test(t1.top.text) && t1.top.take && t1.cur && t1.lists.includes('before_start') && /بند تجريبي/.test(t1.top.text),
      `${tag} m1: top bar «${t1.top.text.slice(0, 60)}», take ${t1.top.take}, the item ${t1.cur && t1.cur.item} (${t1.cur && t1.cur.control}), lists ${t1.lists.join(',')}, tick buttons ${t1.ticks}`);
    // a tick by hand in the drawer (the mission's lists are in it)
    await reveal(pg, '.fl-mpanel');
    ok(!(await small(pg, '.fl-mtop button, .fl-mpanel button')).length && (await ev(pg, () => window.__flight.drawer())), `${tag} top bar and panel targets are 44 px or more`);
    if (t1.ticks) {
      const id = await ev(pg, () => document.querySelector('.fl-mpanel [data-tick]').dataset.tick);
      await reveal(pg, `.fl-mpanel [data-tick="${id}"]`);
      await pg.click(`.fl-mpanel [data-tick="${id}"]`);
      await pg.waitForTimeout(400);
      const done = await ev(pg, (i) => { const li = document.querySelector(`.fl-mpanel li[data-item="${i}"]`); return !!li && li.hasAttribute('data-done'); }, id);
      ok(done, `${tag} a tick by hand in the panel: ${id} done ${done}`);
    }
    await ev(pg, () => document.querySelector('.fl-mpanel').scrollIntoView({ block: 'start' }));
    await shot(pg, `m-play-chk-${tag}`);
    await pg.click('.fl-mtop [data-take]');
    await pg.waitForTimeout(500);
    const tk = await ev(pg, () => ({ card: window.__flight.state().card, aids: window.__flight.mission.state().aids, cur: window.__flight.mission.current() }));
    ok(tk.card === (tk.cur && tk.cur.control) && tk.aids === 1, `${tag} «خذني إليه»: the card of ${tk.card} (the item's control ${tk.cur && tk.cur.control}), aids counted ${tk.aids}`);
    // the coach: the item has waited longer than game.coach.item_wait_s (stepped while paused)
    await ev(pg, () => { window.__sim.pause(); window.__sim.step(120 * 25); window.__sim.resume(); });
    await pg.waitForFunction('window.__flight.mission.top().coach', null, { timeout: 10000 }).catch(() => {});
    const co = await ev(pg, () => window.__flight.mission.top());
    ok(!!co.coach && /سطر مدرّب تجريبي/.test(co.coach) && co.coachCls === 'hint', `${tag} the coach's hint: «${co.coach}» (${co.coachCls})`);
    await layout(pg, tag, 'with the coach');
    await shot(pg, `m-play-${tag}`);

    // ---- a mission's crash: «أعد» = attempt + 1, no logbook entry
    const n0 = await ev(pg, () => window.__flight.mission.logbook().summary.total.n);
    const a0 = await ev(pg, () => window.__flight.mission.attempt);
    await ev(pg, () => window.__sim.setState({ agl_ft: 30, roll: 80, kias: 90 }));
    const crashed = await pg.waitForFunction('window.__flight.state().fly.crash', null, { timeout: 60000 }).then(() => true, () => false);
    const cs = await ev(pg, () => ({ st: window.__flight.mission.state(), n: window.__flight.mission.logbook().summary.total.n }));
    await pg.click('.fl-crash [data-again]');
    await pg.waitForTimeout(400);
    const ca = await ev(pg, () => ({ attempt: window.__flight.mission.attempt, st: window.__flight.mission.state(), crash: window.__flight.state().fly.crash }));
    ok(crashed && cs.st.over === 'failed' && cs.st.reason === 'crash' && cs.n === n0 && !ca.crash && ca.attempt === a0 + 1 && ca.st.phase === 'before_start' && !ca.st.over,
      `${tag} crash in a mission: ${cs.st.over}/${cs.st.reason}, logbook ${n0} → ${cs.n}; «أعد» attempt ${a0} → ${ca.attempt}, phase ${ca.st.phase}`);
    await ev(pg, () => window.__flight.leave());

    // ---- free flight goes into the logbook at «خروج»
    const nf0 = await ev(pg, () => window.__flight.mission.logbook().summary.total.n);
    await ev(pg, () => window.__flight.fly('ramp_run'));
    await pg.waitForFunction('window.__flight.ready && window.__flight.screen === "flight"', null, { timeout: 60000 });
    await ev(pg, () => { window.__sim.pause(); window.__sim.step(120 * 30); window.__sim.resume(); });
    await pg.waitForTimeout(300);
    await pg.click('[data-leave]');
    await pg.waitForFunction('window.__flight.screen === "start"', null, { timeout: 30000 });
    const fl = await ev(pg, () => { const l = window.__flight.mission.logbook(); return { n: l.summary.total.n, free: l.summary.missions.free || null }; });
    ok(fl.n === nf0 + 1 && fl.free && fl.free.n === 1, `${tag} free flight in the logbook at «خروج»: flights ${nf0} → ${fl.n}, free ${JSON.stringify(fl.free)}`);
    clean(pg, tag);
    await pg.context().close();
  }

  // ================================================================ a phone on its side, a subscriber
  {
    const tag = '844x390';
    const pg = await open({ w: 844, h: 390, paid: true, touch: true });
    await pg.waitForSelector('.fl-mcard[data-card="missions"] a[href="#missions"]', { timeout: 30000 });
    ok(await ev(pg, () => document.documentElement.scrollWidth <= window.innerWidth + 1), `${tag} the start cards do not scroll sideways`);
    await shot(pg, `m-start-${tag}`);
    await cards(pg, tag);
    await pg.tap('.fl-mcard[data-card="missions"] a[href="#missions"]');
    await pg.waitForSelector('.fl-ladder', { timeout: 30000 });
    ok(await ev(pg, () => location.hash === '#missions'), `${tag} a tap on the missions card opens #missions`);
    ok(await ev(pg, () => document.documentElement.scrollWidth <= window.innerWidth + 1), `${tag} the ladder does not scroll sideways`);
    await shot(pg, `m-ladder-${tag}`);
    await seen(pg, tag, 'the ladder');
    await pg.tap('a.fl-mis[data-mission="m0_walkaround"]');
    await pg.waitForSelector('.fl-brief');
    await pg.waitForTimeout(500);
    ok(await ev(pg, () => document.documentElement.scrollWidth <= window.innerWidth + 1), `${tag} the briefing does not scroll sideways`);
    await shot(pg, `m-brief-${tag}`);
    await seen(pg, tag, 'the briefing');
    await pg.tap('[data-go]');
    await pg.waitForFunction('window.__flight.ready && window.__flight.mission.id === "m0_walkaround"', null, { timeout: 60000 });
    await pg.waitForFunction('window.__flight.walk && window.__flight.walk.isOpen', null, { timeout: 60000 }).catch(() => {});
    await shot(pg, `m-walk-${tag}`);
    await ev(pg, () => window.__flight.walk.close());
    await pg.waitForTimeout(400);
    // the top bar clear of the yoke pad, its column, the levers and the rudder strip; then the same with the coach speaking
    await layout(pg, tag, 'after the walk card closes');
    await toastClear(pg, tag, 'the walk closed before its end');
    // turned upright and back the mission goes on: no message asks to turn the phone, the flight is not stopped
    await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(800);
    const up = await ev(pg, () => ({ gate: !!document.querySelector('.fl-rotate'), paused: window.__flight.state().fly.paused, inert: document.querySelector('.fl-stage').inert, t: window.__sim.state().t, id: window.__flight.mission.id, phase: window.__flight.mission.state().phase }));
    await pg.waitForFunction((t) => window.__sim.state().t > t, up.t, { timeout: 20000 }).catch(() => {});
    const upT = await ev(pg, () => window.__sim.state().t);
    ok(!up.gate && !up.paused && !up.inert && upT > up.t && up.id === 'm0_walkaround', `${tag} upright in mission 0: no message over it, the flight goes on (t ${r1(up.t, 1000)} → ${r1(upT, 1000)})`);
    await layout(pg, '390x844', 'in a mission');
    await shot(pg, `m-play-390x844`);
    await pg.setViewportSize({ width: 844, height: 390 }); await pg.waitForTimeout(800);
    const rb = await ev(pg, () => ({ paused: window.__flight.state().fly.paused, id: window.__flight.mission.id, phase: window.__flight.mission.state().phase }));
    ok(!rb.paused && rb.id === 'm0_walkaround' && rb.phase === up.phase, `${tag} turned again: mission ${rb.id} goes on in ${rb.phase}`);
    await ev(pg, () => { window.__sim.pause(); window.__sim.step(120 * 25); window.__sim.resume(); });
    await pg.waitForFunction('window.__flight.mission.top().coach', null, { timeout: 10000 }).catch(() => {});
    ok(!!(await ev(pg, () => window.__flight.mission.top().coach)), `${tag} the coach speaks in mission 0's walk-around phase`);
    await layout(pg, tag, 'with the coach');
    await shot(pg, `m-play-${tag}`);
    // the mission's phase and lists in the drawer: a third of the scene's width at most, its whole height
    await reveal(pg, '.fl-mpanel', (s) => pg.tap(s));
    const pan = await ev(pg, () => { const r = document.querySelector('.fl-panel').getBoundingClientRect(), a = document.querySelector('.fl-app').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)), part: r.width / a.width }; });
    ok(pan.h >= 200 && pan.part <= 0.34, `${tag} the drawer in a mission: ${pan.w} px wide (${Math.round(100 * pan.part)} % of the page), ${pan.h} px tall in view`);
    await ev(pg, () => document.querySelector('.fl-mpanel').scrollIntoView({ block: 'start' }));
    await shot(pg, `m-play-chk-${tag}`);
    await pg.tap('[data-panel]'); await pg.waitForTimeout(400);
    // finish mission 0 through the walk-around's cards (touch) and look at the debrief
    await ev(pg, () => window.__flight.walk.open());
    await pg.waitForTimeout(300);
    await walkAll(pg);
    await pg.tap('.fl-walk [data-wend]');
    await pg.waitForFunction('window.__flight.mission.debrief() && window.__flight.mission.debrief().open', null, { timeout: 30000 });
    // turned upright and back with the debrief open (review P6C-1): the yoke, the levers and the brakes stay hidden behind it, the
    // focus goes back into it, the flight stays stopped
    await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(800);
    await pg.setViewportSize({ width: 844, height: 390 }); await pg.waitForTimeout(800);
    const dr = await ev(pg, () => ({ ctl: document.querySelector('.fl-ctl').hidden, inDb: document.querySelector('.fl-debrief').contains(document.activeElement), act: document.activeElement ? document.activeElement.id || document.activeElement.tagName : null, paused: window.__flight.state().fly.paused, open: window.__flight.mission.debrief().open }));
    ok(dr.ctl && dr.inDb && dr.paused && dr.open, `${tag} the debrief through a turn upright and back: the flight controls hidden ${dr.ctl}, focus ${dr.act} in the debrief ${dr.inDb}, the flight stopped ${dr.paused}`);
    await shot(pg, `m-debrief-self-${tag}`);
    await pg.tap('.fl-debrief [data-self="ok"]');
    await pg.waitForTimeout(300);
    const db = await ev(pg, () => { const r = document.querySelector('.fl-db-box').getBoundingClientRect(); return { fits: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, step: window.__flight.mission.debrief().step }; });
    ok(db.fits && db.step === 'result', `${tag} the debrief box inside the screen (it scrolls), step ${db.step}`);
    await shot(pg, `m-debrief-${tag}`);
    await pg.tap(await ev(pg, () => (document.querySelector('.fl-debrief [data-db-next]') ? '.fl-debrief [data-db-next]' : '.fl-debrief [data-db-log]')));
    await pg.waitForFunction('window.__flight.over()', null, { timeout: 30000 });
    const after = await ev(pg, () => ({ over: window.__flight.over(), held: window.__ck.state().held, db: !!(window.__flight.mission.debrief() || {}).open, t: (document.querySelector('.fl-over .fl-brief h2') || {}).textContent || '' }));
    ok(after.held && after.db && (after.over === 'logbook' || (after.over === 'brief' && after.t === GRADED[1].title_ar)), `${tag} from the debrief to «${after.over}» (${after.t}) over the held cockpit, the debrief still under it`);
    // «التالي»: the next mission's briefing shows from its top (it was drawn where «ابدأ» of mission 0 had been)
    if (after.over === 'brief') { await shot(pg, `m-next-${tag}`); await seen(pg, tag, 'the next briefing'); }
    await pg.goto('about:blank'); await pg.goto(U + SOLO + '#logbook');
    await pg.waitForSelector('.fl-log');
    await shot(pg, `m-logbook-${tag}`);
    await seen(pg, tag, 'the logbook');
    clean(pg, tag);
    await pg.context().close();
  }

  // ================================================================ a phone on its side, on final: the windshield is free (ق201)
  // the runway's place on the screen from the frame's own camera (__flight.flight.view, walk_view.js project) against the boxes of
  // the mission's bar, the coach, the rudder strip and the toast
  {
    const { project } = await import(path.join(ROOT, 'site/v2/flight/walk_view.js'));
    const W = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/world.json'), 'utf8')), A = W.airports[0], rwy = A.runways.find((r) => r.ids.includes('27'));
    const y = A.elev_ft * FT, hw = rwy.width_m / 2, corners = [rwy.a, rwy.b].flatMap(([x, z]) => [[x, y, z - hw], [x, y, z + hw]]);
    const pg = await open({ w: 844, h: 390, touch: true, paid: true });
    await ev(pg, () => window.__flight.mission.start('m5c_xwind'));
    await pg.waitForFunction('window.__flight.ready && window.__flight.state().fly.world.pending === 0', null, { timeout: 90000 }).catch(() => {});
    await ev(pg, () => window.__sim.pause());
    for (const [w, h] of [[844, 390], [740, 360], [915, 412], [667, 375]]) {
      const tag = `${w}x${h}`;
      await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(900);
      const boxes = (hideTools) => ev(pg, (hide) => {
        const t = document.querySelector('.fl-bar [data-ctl]'), hidden = () => ![...document.querySelectorAll('.fl-ctl-pad')].some((e) => e.getBoundingClientRect().width > 0);
        if (t && hidden() !== hide) t.click();
        const st = document.querySelector('.fl-stage').getBoundingClientRect(), R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left - st.left, t: r.top - st.top, r: r.right - st.left, b: r.bottom - st.top }; };
        const F = window.__flight.flight, on = (q) => [...document.querySelectorAll(q)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => ({ name: e.className.split(' ')[0], ...R(e) }));
        return { view: { eye: F.view.eye, quat: F.view.quat, fov: F.view.fov }, w: st.width, h: st.height, cam: document.querySelector('.fl-stage').dataset.cam, tools: !hidden(), take: !!document.querySelector('.fl-mtop [data-take]'),
          glare: window.__flight.rig.fly ? window.__flight.rig.fly.glare : 0.3 * st.height, pfd: window.__flight.rig.fly ? window.__flight.rig.fly.pfd.y : st.height,   // px from the stage's top: the windshield's lower edge, the PFD
          els: on('.fl-mtop, .fl-mstack .fl-chip, .fl-coach, .fl-ctl-rudrow, .fl-ctl-yoke, .fl-ctl-levers, .fl-toast[data-on]'), pad: on('.fl-ctl-pad')[0] || null };
      }, hideTools);
      const judge = (b, when) => {
        const ps = corners.map((c) => project(b.view, { w: b.w, h: b.h }, c)).filter((q) => q.front), rw = { l: Math.min(...ps.map((q) => q.x)), r: Math.max(...ps.map((q) => q.x)), t: Math.min(...ps.map((q) => q.y)), b: Math.max(...ps.map((q) => q.y)) };
        const over = b.els.filter((e) => e.l < rw.r + 24 && e.r > rw.l - 24 && e.t < rw.b + 24 && e.b > rw.t - 24).map((e) => e.name);
        const inSky = b.els.filter((e) => e.name !== 'fl-ctl' && e.t < b.glare).map((e) => `${e.name} at ${Math.round(e.t)}`);
        ok(b.cam === 'cockpit' && ps.length === 4 && rw.l > 0 && rw.r < b.w && rw.t > 0 && b.els.some((e) => e.name === 'fl-mtop') && !over.length && !inSky.length,
          `${tag} on final ${when}: the runway at ${Math.round(rw.l)}–${Math.round(rw.r)}, ${Math.round(rw.t)}–${Math.round(rw.b)} of ${Math.round(b.w)}x${Math.round(b.h)}; over it or within 24 px: ${over.join(', ') || 'none'}; above the glareshield: ${inSky.join(', ') || 'none'} (take ${b.take})`);
      };
      const shown = await boxes(false);
      judge(shown, 'with the tools');
      const bar = shown.els.find((e) => e.name === 'fl-mtop'), words = shown.els.filter((e) => /^fl-(mtop|chip|coach)$/.test(e.name)), hits = shown.els.filter((e) => /^fl-ctl/.test(e.name) && e.l < bar.r && bar.l < e.r && e.t < bar.b && bar.t < e.b).length;
      const foot = Math.max(...words.map((e) => e.b));
      ok(shown.tools && bar.r <= shown.w && !hits && foot <= shown.pfd + 1, `${tag} the mission's words between the windshield and the PFD (${Math.round(bar.t)}–${Math.round(foot)}, the PFD at ${Math.round(shown.pfd)}), over none of the flight controls (${hits})`);
      // the page's bar is one row, and the longest state leaves the pilot's item a line of its own (it was one word a line)
      const nar = await ev(pg, () => {
        const rows = new Set([...document.querySelectorAll('.fl-bar button')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2)));
        const c = document.querySelector('.fl-mstack .fl-chip'), t = c.textContent; c.textContent = 'على الأرض · فرامل الوقوف مشدودة';
        const it = document.querySelector('.fl-mt-it').getBoundingClientRect(), b = document.querySelector('.fl-mtop').getBoundingClientRect(), q = c.getBoundingClientRect(); c.textContent = t;
        return { rows: rows.size, item: Math.round(it.width), bar: Math.round(b.height), chip: `${Math.round(q.width)}x${Math.round(q.height)}`, small: [...document.querySelectorAll('.fl-bar button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 43.9 || r.height < 43.9); }).length };
      });
      ok(nar.rows === 1 && !nar.small && nar.item >= 90 && nar.bar <= 90, `${tag} the way out, the views and the icons on ${nar.rows} row, all 44 px or more; with the longest state (${nar.chip}) the bar is ${nar.bar} px high and its item ${nar.item} px wide`);
      if (w === 844) await shot(pg, `m-final-${tag}`);
      const off = await boxes(true);
      judge(off, 'with the tools hidden');
      ok(!off.tools, `${tag} «أدوات» hid the tools`);
      await boxes(false);
    }
    await pg.setViewportSize({ width: 844, height: 390 }); await pg.waitForTimeout(700);
    // the settings opened while a control's card is open come over it (they opened under it)
    await pg.tap('.fl-mtop [data-take]');
    await pg.waitForFunction(() => { const c = document.querySelector('.fl-card:not([hidden])'); return !!c && c.getBoundingClientRect().height > 40; }, null, { timeout: 20000 }).catch(() => {});
    const card0 = await ev(pg, () => { const c = document.querySelector('.fl-card:not([hidden])'); return c ? Math.round(c.getBoundingClientRect().height) : 0; });
    // the card stands off the control it speaks of
    const off0 = await ev(pg, () => { const c = document.querySelector('.fl-card:not([hidden])').getBoundingClientRect(), st = document.querySelector('.fl-stage').getBoundingClientRect(), id = window.__flight.state().card, r = window.__flight.rects().find((x) => x.id === id); return { id, free: !!r && !(r.x + st.left < c.right && c.left < r.x + r.w + st.left && r.y + st.top < c.bottom && c.top < r.y + r.h + st.top) }; });
    ok(off0.free, `844x390 the card of ${off0.id} stands off the control`);
    await reveal(pg, '[data-set]', (s) => pg.tap(s));   // the open card lies over the drawer's buttons there: the button by the keyboard's way
    await ev(pg, () => { const b = document.querySelector('[data-set]'); b.focus(); b.click(); }); await pg.waitForTimeout(400);
    const top = await ev(pg, () => { const f = document.querySelector('.fl-set'), r = f && f.getBoundingClientRect(), h = r && document.elementFromPoint(r.left + r.width / 2, Math.min(r.bottom, window.innerHeight) - 20); return { set: !!r, on: !!(h && h.closest('.fl-set')), card: !!document.querySelector('.fl-card:not([hidden])') }; });
    ok(card0 > 40 && top.set && top.on && !top.card, `844x390 «خذني إليه» opened a card of ${card0} px; the settings opened then are on top ${top.on}, the card left open ${top.card}`);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);   // the settings, then the drawer
    ok(await ev(pg, () => !window.__flight.drawer() && !document.querySelector('.fl-set') && window.__flight.mission.id === 'm5c_xwind'), '844x390 Escape closes the settings, then the drawer; the mission is still there');
    // from outside the bar's words keep a line of their own beside the chip (they were one word a line)
    await ev(pg, () => window.__flight.flight.cycleCamera()); await pg.waitForTimeout(700);
    const ext = await ev(pg, () => { const b = document.querySelector('.fl-mtop').getBoundingClientRect(), st = document.querySelector('.fl-stage').getBoundingClientRect(), it = document.querySelector('.fl-mt-it'); return { cam: document.querySelector('.fl-stage').dataset.cam, w: Math.round(b.width), t: Math.round(b.top - st.top), item: it ? Math.round(it.getBoundingClientRect().width) : null }; });
    ok(ext.cam === 'chase' && ext.t < 20 && (ext.item == null || ext.item >= 90), `844x390 from outside the bar at ${ext.t} px from the top, ${ext.w} px wide, its item's line ${ext.item} px`);
    await shot(pg, 'm-final-chase-844x390');
    clean(pg, '844x390 final');
    await pg.context().close();
  }

  // ================================================================ desktop, a subscriber with every mission open (a seeded summary)
  {
    const tag = '1280x800 missions';
    const seedProgress = { lessons: {}, parts: [], badges: [], days: [], flight: { v: 1, missions: Object.fromEntries(GRADED.map((m) => [m.id, { best: 'C', points: 70, n: 1, hobbs_h: 0, air_h: 0, landings: 0 }])), total: { n: GRADED.length, hobbs_h: 0, air_h: 0, landings: 0 }, last: [] } };
    const pg = await open({ w: 1280, h: 800, paid: true, init: [['birjis-v2-progress', JSON.stringify(seedProgress)]] });
    await pg.waitForSelector('[data-card="missions"] a[href="#missions"]', { timeout: 30000 });
    const lst = await ev(pg, () => window.__flight.mission.list());
    ok(GRADED.every((m) => (lst.find((x) => x.id === m.id) || {}).open), `${tag}: every graded mission open on the seeded summary (${lst.filter((x) => x.open).length}/${lst.length})`);
    // every mission: its briefing, «ابدأ», its first phase, «خروج»
    const started = [];
    for (const m of GRADED) {
      await ev(pg, (id) => { location.hash = '#mission-' + id; }, m.id);
      const bOk = await pg.waitForFunction((t) => { const b = document.querySelector('.fl-brief'); return !!b && b.querySelector('h2').textContent === t && !!b.querySelector('[data-go]'); }, m.title_ar, { timeout: 15000 }).then(() => true, () => false);
      const br = await ev(pg, () => ({ hash: location.hash, goal: (document.querySelector('.fl-br-goal') || {}).textContent, crit: document.querySelectorAll('.fl-br-crit li[data-crit]').length }));
      await pg.click('.fl-brief [data-go]');
      const go = await pg.waitForFunction((id) => window.__flight.ready && window.__flight.screen === 'flight' && window.__flight.mission.id === id, m.id, { timeout: 60000 }).then(() => true, () => false);
      const st = await ev(pg, () => ({ phase: window.__flight.mission.state() && window.__flight.mission.state().phase, hash: location.hash }));
      const good = bOk && br.hash === '#mission-' + m.id && br.goal === 'هدف تجريبي للمهمة' && br.crit >= 1 && go && st.phase === phase0(m) && st.hash === '#play-' + m.id;
      if (good) started.push(m.id); else ok(false, `${tag}: ${m.id} briefing ${bOk} (${br.hash}, goal «${br.goal}», ${br.crit} criteria), started ${go} in ${st.phase} (first phase ${phase0(m)}, ${st.hash})`);
      await pg.click('[data-leave]');
      await pg.waitForFunction(() => window.__flight.screen === 'start', null, { timeout: 30000 });
    }
    ok(started.length === GRADED.length, `${tag}: every mission opens its briefing (the stubbed goal, its criteria) and «ابدأ» starts it at its first phase: ${started.length}/${GRADED.length}`);

    // ---- mission 1: the engine started from cold and dark with the real controls; the items tick themselves
    {
      const s0 = await ev(pg, () => { const okS = window.__flight.mission.start('m1_start'); window.__sim.pause(); return { okS, sim: window.__sim.state(), phase: window.__flight.mission.state().phase }; });
      ok(s0.okS && s0.sim.rpm === 0 && s0.phase === 'before_start', `${tag} m1 starts cold and dark: ${s0.sim.rpm} RPM, phase ${s0.phase}`);
      await inject(pg, { start: 'before_start', afterStart: 'hold' });
      const a = await fly(pg, (r) => r.phase === 'hold', 40);
      await ev(pg, () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await pg.waitForTimeout(300);
      const run = await ev(pg, () => ({ out: { running: window.__flight.sys.out.eng.running, rpm: window.__sim.state().rpm, oilP: window.__flight.sys.out.eng.oilP }, done: [...document.querySelectorAll('.fl-mpanel li[data-done]')].length, phase: window.__flight.mission.state().phase, sw: { bat: window.__flight.sys.sw['elec.bat'], mags: window.__flight.sys.sw['eng.mags'] } }));
      const autos = a.evs.filter((e) => e.src === 'checklist' && e.kind === 'item_done' && e.by === 'auto').map((e) => e.item);
      ok(a.r.phase === 'hold' && run.out.running && run.out.rpm > 500 && run.sw.bat === 'ON' && run.sw.mags === 'BOTH',
        `${tag} m1: the engine started with the real switches and levers (battery ${run.sw.bat}, magnetos ${run.sw.mags}): ${Math.round(run.out.rpm)} RPM, oil ${r1(run.out.oilP)} psi, mission phase ${run.phase}`);
      ok(autos.length >= 5 && run.done >= 1, `${tag} m1: ${autos.length} checklist items ticked themselves (${autos.slice(0, 8).join(', ')}…), ${run.done} shown done in the panel`);
      await pg.screenshot({ path: path.join(SHOTS, `m-m1-started-${tag.replace(/ /g, '-')}.png`) });
      const b1 = await fly(pg, null, 40);
      const dn = b1.evs.find((e) => e.src === 'mission' && e.kind === 'mission_done');
      const db = await pg.waitForFunction('window.__flight.mission.debrief() && window.__flight.mission.debrief().open', null, { timeout: 30000 }).then(() => ev(pg, () => window.__flight.mission.debrief()), () => null);
      ok(!!dn && b1.r.over === 'done' && !!db && /^[SABC]$/.test(dn.result.grade), `${tag} m1 done: grade ${dn && dn.result.grade} (${dn && dn.result.points}), the debrief open ${!!db}`);
      await ev(pg, () => window.__flight.leave());
      await pg.waitForFunction(() => window.__flight.screen === 'start', null, { timeout: 30000 });
    }

    // ---- mission 5a: a good landing and its debrief; «أعد»; a landing aimed at the threshold (td_short)
    {
      const at5 = await ev(pg, () => { window.__mark = 11; window.__flight.mission.start('m5a_xwind'); window.__sim.pause(); return window.__flight.mission.attempt; });
      await inject(pg, { start: 'final', kias: true });
      const a = await fly(pg, null, 80);
      const S = await ev(pg, () => JSON.parse(JSON.stringify(window.__mpilot.S)));
      const dn = a.evs.find((e) => e.src === 'mission' && e.kind === 'mission_done');
      const res = dn && dn.result, crit = (id) => (res ? res.criteria.find((c) => c.id === id) : null);
      const td = S.events.find((e) => e.kind === 'touchdown');
      const aimFt = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/world.json'), 'utf8')).standards.markings.aiming_start_ft.v;
      const tz = crit('touchdown_zone'), sk = crit('touchdown_sink'), as = crit('approach_spd');
      ok(!!dn && !S.crash && tz && tz.pass && sk && sk.pass && as && as.pass, `${tag} m5a flown to a stop: ${res && res.grade} ${res && res.points}; touchdown_zone ${tz && tz.measured} ft, sink ${sk && sk.measured} ft/s, approach ${as && as.measured} kt`);
      ok(td && tz && Math.abs(tz.measured - r1(td.x_from_thr_m / FT - aimFt)) < 0.051 && Math.abs(sk.measured - r1(td.sink_fps)) < 0.051,
        `${tag} m5a the debrief's touchdown is __sim's touchdown event: ${tz && tz.measured} ft past the aim point (${td && r1(td.x_from_thr_m / FT)} ft past the threshold − ${aimFt}), ${sk && sk.measured} ft/s (event ${td && r1(td.sink_fps, 100)})`);
      ok(as && S.kiasAir.length > 100 && S.kiasAir.some((k) => Math.abs(k - as.measured) < 0.051), `${tag} m5a approach_spd ${as && as.measured} kt is one of the ${S.kiasAir.length} KIAS the pilot read in the air (${Math.min(...S.kiasAir)}–${Math.max(...S.kiasAir)})`);
      await pg.waitForFunction('window.__flight.mission.debrief() && window.__flight.mission.debrief().open', null, { timeout: 30000 });
      await pg.click('.fl-debrief [data-self="good"]');
      const d = await ev(pg, () => ({ d: window.__flight.mission.debrief(), rows: [...document.querySelectorAll('.fl-debrief [data-crit]')].map((r) => r.dataset.crit) }));
      ok(res && d.d.step === 'result' && d.d.grade === res.grade && d.d.points === res.points && d.d.saved.ok,
        `${tag} m5a the debrief shows the mission's result: ${d.d.grade} ${d.d.points} (result ${res && res.grade} ${res && res.points}), saved ${JSON.stringify(d.d.saved)}`);
      await pg.screenshot({ path: path.join(SHOTS, `m-m5a-debrief-${tag.replace(/ /g, '-')}.png`) });
      // «أعد»: attempt 2 on the same page, then a landing aimed at the threshold
      await pg.click('.fl-debrief [data-db-again]');
      await ev(pg, () => window.__sim.pause());
      const ag = await ev(pg, () => ({ mark: window.__mark, attempt: window.__flight.mission.attempt, phase: window.__flight.mission.state().phase, db: window.__flight.mission.debrief() }));
      ok(ag.mark === 11 && ag.attempt === at5 + 1 && ag.phase === 'approach' && !ag.db, `${tag} m5a «أعد» without a reload: attempt ${at5} → ${ag.attempt} (the seeded summary counted one), phase ${ag.phase}`);
      await inject(pg, { start: 'final', aim_m: 0 });
      const b2 = await fly(pg, null, 80);
      const dn2 = b2.evs.find((e) => e.src === 'mission' && e.kind === 'mission_done');
      const tz2 = dn2 && dn2.result.criteria.find((c) => c.id === 'touchdown_zone');
      const fail2 = b2.evs.find((e) => e.src === 'mission' && e.kind === 'criterion_fail' && e.id === 'touchdown_zone');
      const wTd = await ev(pg, () => window.__flight.P.v('score.w_touchdown'));
      ok(!!tz2 && tz2.pass === false && tz2.rule_id === 'td_short' && tz2.deducted === wTd && tz2.measured < 0 && !!fail2 && fail2.rule_id === 'td_short',
        `${tag} m5a aimed at the threshold: touchdown_zone ${tz2 && tz2.measured} ft (short of the aim point), rule ${tz2 && tz2.rule_id}, −${tz2 && tz2.deducted} (score.w_touchdown ${wTd}); grade ${dn2 && dn2.result.grade} ${dn2 && dn2.result.points}`);
      await pg.waitForFunction('window.__flight.mission.debrief() && window.__flight.mission.debrief().open', null, { timeout: 30000 });
      await pg.click('.fl-debrief [data-self="ok"]');
      const row = await ev(pg, () => { const r = document.querySelector('.fl-debrief [data-crit="touchdown_zone"]'); return r ? r.textContent : ''; });
      ok(new RegExp(`${wTd}`).test(row), `${tag} m5a the debrief's row for touchdown_zone shows the −${wTd}`);
      await pg.screenshot({ path: path.join(SHOTS, `m-m5a-short-${tag.replace(/ /g, '-')}.png`) });
      const lg = await ev(pg, () => { const l = window.__flight.mission.logbook(); return { n: l.entries.filter((e) => e.mission === 'm5a_xwind').length, m: l.summary.missions.m5a_xwind }; });
      await pg.reload();
      await pg.waitForFunction('window.__flight && window.__flight.mission', null, { timeout: 30000 });
      const lg2 = await ev(pg, () => { const l = window.__flight.mission.logbook(); return { n: l.entries.filter((e) => e.mission === 'm5a_xwind').length, m: l.summary.missions.m5a_xwind, st: l.state }; });
      ok(lg.n === 2 && lg.m.n === 3 && lg2.n === 2 && lg2.m.n === 3 && lg2.m.best === lg.m.best && lg2.st.log === 'ok',
        `${tag} m5a both landings in the logbook (${lg.n} entries; the summary ${lg.m.n} with the seeded one, best ${lg.m.best}), and after a reload (${lg2.n}, ${lg2.m.n}, ${lg2.m.best})`);
    }

    // ---- mission 6: the engine fails in the climb at its height
    {
      await pg.goto('about:blank'); await pg.goto(U + SOLO);   // the reload above opened its own address again, the mission
      await pg.waitForSelector('[data-card="missions"]', { timeout: 30000 });
      await ev(pg, () => { window.__flight.mission.start('m6_efato'); window.__sim.pause(); });
      await inject(pg, { start: 'takeoff', glide: true });
      const trig = await ev(pg, () => window.__flight.P.v('game.mission.efato_agl_ft'));
      const a = await fly(pg, (r) => r.phase === 'glide', 40);
      const S = await ev(pg, () => JSON.parse(JSON.stringify(window.__mpilot.S)));
      const ff = a.evs.find((e) => e.src === 'mission' && e.kind === 'failure_fired');
      const ms = await ev(pg, () => window.__flight.mission.state());
      await ev(pg, () => window.__mpilot.run(150));
      const eng = await ev(pg, () => ({ running: window.__flight.sys.out.eng.running, rpm: window.__sim.state().rpm }));
      ok(!!ff && ff.fail === 'engine' && ff.opens === 'em_fail_after_to' && S.samples.fail && S.samples.fail.agl_ft >= trig && S.samples.fail.agl_ft < trig + 3 && ms.lists.includes('em_fail_after_to') && !eng.running,
        `${tag} m6: the engine failure fired at ${S.samples.fail && S.samples.fail.agl_ft} ft AGL (trigger ${trig}), the list ${ff && ff.opens} open ${ms.lists.includes('em_fail_after_to')}, 5 s later the engine stopped (${Math.round(eng.rpm)} RPM windmilling)`);
      await pg.screenshot({ path: path.join(SHOTS, `m-m6-fail-${tag.replace(/ /g, '-')}.png`) });
      await ev(pg, () => window.__flight.leave());
    }

    // ---- mission 0 ended (boarded straight through the mission) with the walk-around still open: the debrief closes it and the
    //      flight controls stay off behind the debrief (review P6C-1: walkClose switched them back on)
    {
      await pg.waitForFunction(() => window.__flight.screen === 'start', null, { timeout: 30000 });
      await ev(pg, () => window.__flight.mission.start('m0_walkaround'));
      await pg.waitForFunction('window.__flight.ready && window.__flight.walk && window.__flight.walk.isOpen', null, { timeout: 60000 });
      const wb = await ev(pg, () => {
        const M = window.__flight.mission;
        for (const p of M.state().walk.points) { const seen = M.walk(p).find((e) => e.kind === 'walk_seen'); for (const it of (seen && seen.items) || []) M.fix(it); }
        const open = window.__flight.walk.isOpen;
        M.board();
        return { open };
      });
      const dOk = await pg.waitForFunction('window.__flight.mission.debrief() && window.__flight.mission.debrief().open', null, { timeout: 30000 }).then(() => true, () => false);
      await pg.waitForTimeout(300);
      const wc = await ev(pg, () => ({ walk: window.__flight.walk.isOpen, ctl: document.querySelector('.fl-ctl').hidden, inDb: document.querySelector('.fl-debrief').contains(document.activeElement), paused: window.__flight.state().fly.paused }));
      ok(wb.open && dOk && !wc.walk && wc.ctl && wc.inDb && wc.paused,
        `${tag} m0 boarded with the walk-around open: the debrief ${dOk} closed it (${!wc.walk}), the flight controls stay hidden ${wc.ctl}, focus in the debrief ${wc.inDb}, the flight stopped ${wc.paused}`);
      await ev(pg, () => window.__flight.leave());
    }
    clean(pg, tag);
    await pg.context().close();
  }

  // ================================================================ the old app's keys and a corrupt log
  {
    const tag = '1280x800 old keys';
    const OLD = { 'atlas-fly-best': '{"st":2,"sink":420}', 'birjis-xp': '{"xp":120,"aw":{"c7land:c172":1,"land:a380":1,"land:b737":1}}', 'birjis-flight-log': '{not json' };
    const pg = await open({ w: 1280, h: 800, paid: true, hash: '#logbook', init: Object.entries(OLD) });
    await pg.waitForSelector('.fl-log', { timeout: 30000 });
    const raw = () => ev(pg, (ks) => Object.fromEntries(ks.map((k) => [k, localStorage.getItem(k)])), Object.keys(OLD));
    const v0 = await ev(pg, () => ({ old: [...document.querySelectorAll('.fl-log-old li')].map((l) => l.textContent), warn: (document.querySelector('.fl-log-warn') || {}).textContent || '', st: window.__flight.mission.logbook().state, legacy: window.__flight.mission.logbook().legacy.map((r) => r.id) }));
    ok(v0.old.length === 3 && v0.legacy.join() === 'old_best_landing,old_cessna_landing,old_landings' && /420/.test(v0.old[0]) && /2/.test(v0.old[2]),
      `${tag}: the old app's rows on the logbook screen: ${v0.legacy.join(', ')}`);
    ok(v0.st.log === 'corrupt' && /تعذّرت قراءته/.test(v0.warn), `${tag}: the corrupt log is named and left: state ${v0.st.log}`);
    await shot(pg, `m-logbook-old-${tag.replace(/ /g, '-')}`);
    // a mission's end with these keys: the summary takes the grade, the log is not written over, the old keys untouched
    await ev(pg, () => window.__flight.mission.start('m0_walkaround'));
    await pg.waitForFunction('window.__flight.walk && window.__flight.walk.isOpen', null, { timeout: 60000 }).catch(() => {});
    await walkAll(pg);
    await pg.click('.fl-walk [data-wend]');
    await pg.waitForFunction('window.__flight.mission.debrief() && window.__flight.mission.debrief().open', null, { timeout: 30000 });
    await pg.click('.fl-debrief [data-self="good"]');
    const d = await ev(pg, () => ({ d: window.__flight.mission.debrief(), sum: window.__flight.mission.logbook().summary.missions.m0_walkaround }));
    const r1v = await raw();
    ok(d.d.saved.ok && d.sum && d.sum.n === 1 && JSON.stringify(r1v) === JSON.stringify(OLD),
      `${tag}: m0's grade ${d.d.grade} in the summary (n ${d.sum && d.sum.n}); the corrupt log and the old keys byte-identical after the write`);
    await pg.reload();
    await pg.waitForFunction('window.__flight && window.__flight.mission', null, { timeout: 30000 });
    const r2v = await raw();
    const v2 = await ev(pg, () => ({ st: window.__flight.mission.logbook().state, n: (window.__flight.mission.logbook().summary.missions.m0_walkaround || {}).n }));
    ok(JSON.stringify(r2v) === JSON.stringify(OLD) && v2.st.log === 'corrupt' && v2.n === 1, `${tag}: after a reload the same: the three keys byte-identical, the summary keeps m0 (${v2.n})`);
    clean(pg, tag);
    await pg.context().close();
  }

  // ================================================================ a visitor
  {
    const tag = 'visitor';
    const pg = await open({ w: 1280, h: 800, paid: false, hash: '#mission-m0_walkaround' });
    await pg.waitForSelector('.fl-mlock', { timeout: 30000 });
    const v = await ev(pg, () => ({ hash: location.hash, locks: [...document.querySelectorAll('.fl-start .locked a')].map((a) => a.getAttribute('href')), cards: [...document.querySelectorAll('.fl-start .card h3')].map((h) => h.textContent.trim()), screen: window.__flight.screen }));
    ok(v.hash === '' && v.locks.length === 5 && v.locks.every((h) => h === '/account/?next=%2Fc172%2Fflight%2F#code') && v.cards.length === 6 && v.screen === 'start',
      `${tag}: #mission-… back to the start screen, ${v.locks.length} locks → the code box`);
    const vs = await ev(pg, () => ({ ret: window.__flight.mission.start('m0_walkaround') }));
    await pg.waitForFunction('window.__flight.ready && window.__flight.over() === "lock"', null, { timeout: 60000 }).catch(() => {});
    Object.assign(vs, await ev(pg, () => ({ id: window.__flight.mission.id, st: window.__ck.state(), over: window.__flight.over(), code: (document.querySelector('.fl-over .locked a, .fl-over a[href*="#code"]') || { getAttribute: () => null }).getAttribute('href') })));
    ok(vs.ret === false && !vs.id && vs.st.held && vs.st.view === 'explore' && vs.over === 'lock' && vs.code === '/account/?next=%2Fc172%2Fflight%2F#code', `${tag}: __flight.mission.start refused (${vs.ret}): the cockpit held in «${vs.st.view}», the code box's link over it (${vs.over}, ${vs.code})`);
    await ev(pg, () => window.__flight.leave());
    await pg.waitForFunction('window.__flight.screen === "start"', null, { timeout: 30000 });
    for (const h of ['#missions', '#logbook', '#play-m0_walkaround']) {
      await ev(pg, (x) => { location.hash = x; }, h);
      await pg.waitForTimeout(400);
      const s = await ev(pg, () => ({ hash: location.hash, sub: document.querySelector('.fl-start') && document.querySelector('.fl-start').dataset.sub, screen: window.__flight.screen }));
      ok(s.sub === 'start' && s.screen === 'start', `${tag}: ${h} stays on the start screen (${s.hash || '«»'})`);
    }
    ok(pg._ck === 0, `${tag}: no /api/cockpit/1 (${pg._ck})`);
    // no paid text: not in the page, not in any file of this site it loaded (the files read from dist/site, as served)
    {
      const { runs, free } = paidRuns();
      const urls = await ev(pg, () => [location.href, ...performance.getEntriesByType('resource').map((e) => e.name)]);
      let text = await ev(pg, () => document.documentElement.outerHTML + '\n' + document.body.innerText);
      let files = 0;
      for (const u of new Set(urls.filter((x) => x.startsWith(U)).map((x) => x.split(/[?#]/)[0]))) {
        let pth = decodeURIComponent(u.slice(U.length)); if (pth.endsWith('/')) pth += 'index.html';
        const f = path.join(SITE, pth);
        if (f.startsWith(SITE) && fs.existsSync(f) && fs.statSync(f).isFile() && /\.(html|js|json|css|txt)$/.test(f)) { text += '\n' + fs.readFileSync(f, 'utf8'); files++; }
      }
      text = unescaped(text);
      const found = (x) => runs.filter((t) => x.includes(t)).length, hits = found(text), esc = (t) => t.replace(/[^\x20-\x7e]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
      const ar = runs.filter((t) => /[\u0600-\u06ff]/.test(t));
      ok(ar.length > 50 && ar.every((t) => found(unescaped(`x="${esc(t)}"`)) >= 1), `${tag}: the search finds each of the ${ar.length} Arabic runs written as letters or as escapes`);
      ok(runs.length > 50 && files > 5 && hits === 0, `${tag}: none of ${runs.length} runs of the paid game texts in the page or the ${files} files it loaded (${hits} found; ${free.length} more are public names and phrases of content/c172/cockpit.json)`);
    }
    await shot(pg, `m-start-${tag}`);
    clean(pg, tag);
    await pg.context().close();
  }

  await end();
})().catch((e) => { for (const m of fails) console.log('FAIL ' + m); console.error(`stopped after ${oks.length} ok:`, e); process.exit(2); });
