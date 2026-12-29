// The one cockpit of the Cessna, as a student meets it (docs/COCKPIT-UNIFY-PLAN.md, the acceptance list of phase 1): the app as it is
// published (dist/claude) with the published viewer's frame rule, on three sizes: a phone upright, a tablet on its side, a desktop.
//   1  the ways in (Home's card, «القمرة», the Cockpit and Flight tabs, a lesson's link, the search's old names) all lead to the 3D cockpit; the
//      flat instrument strip is nowhere; the app's own bars stay round it
//   2  both G1000 screens are on from the first look, and their numbers change once it moves
//   3  explore, fly and checklist are one scene: the same frame, canvas and renderer, and every switch as it was left; so is a visit to
//      another section
//   4  no button lies over another and no button's words are cut, in each of the six states; the drawer's share of the screen
//   5  no error in the console
// The flight is flown by the script of tests/lib/circuit_fly.cjs from the runway to the landing: the pictures are of that flight.
// usage: node tests/cockpit_unify_test.js [phone|ipad|desk]   (after npm run build and node tools/pages/review_book.mjs)
//        --shots <dir>  keeps <size>-1-runway … <size>-6-explore-drawer as JPEG, the pictures of docs/screens/cockpit-after
//        CK_DIR=<dir>   another copy than dist/claude
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const { circuit, circuitScript } = require('./lib/circuit_fly.cjs');
const ROOT = path.dirname(__dirname), DIR = process.env.CK_DIR || path.join(ROOT, 'dist/claude');
const at = process.argv.indexOf('--shots'), SHOTS = at > 0 ? process.argv[at + 1] : '', ONLY = process.argv.slice(2).filter((a) => /^(phone|ipad|desk)$/.test(a));
const SIZES = { phone: { width: 390, height: 844, touch: true }, ipad: { width: 1180, height: 820, touch: true }, desk: { width: 1440, height: 900, touch: false } };
const CSP = "frame-src blob: data:";   // the part of the viewer's policy that the cockpit's frame meets
const DRAWER_PART = 0.25, SHEET_PART = 0.45;   // the owner's brief: a quarter of the width; an upright phone's sheet: contract, section 5
const BY_HAND = [['land', 'ON'], ['nav_lights', 'ON'], ['flaps', 10], ['throttle', 0.2]], SW = ['elec.bat', 'elec.alt', 'elec.avn1', 'elec.avn2', 'eng.throttle', 'eng.mixture', 'ctl.flaps_cmd', 'ctl.park', 'lights.land', 'lights.nav'];
const oks = [], fails = [], ok = (c, m) => { (c ? oks : fails).push(m); if (!c) console.log('FAIL', m); };
const r1 = (x) => Math.round(x * 10) / 10;

// in a page: the visible buttons and fields, what lies over them, and words that do not fit. hits: the 3D tap targets are not buttons of the page
function layoutOf(opt) {
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && +s.opacity > 0.05 && !e.closest('[hidden],[inert]') && r.bottom > 1 && r.right > 1 && r.top < innerHeight - 1 && r.left < innerWidth - 1; };
  const name = (e) => (e.getAttribute('aria-label') || e.textContent || e.title || e.className || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
  const root = document.querySelector(opt.root) || document.body, all = [...root.querySelectorAll('button,a[href],select,input,[role="slider"],[data-box]')].filter((e) => !e.closest('.fl-hitlayer') && vis(e) && (!opt.skip || !e.closest(opt.skip)));
  // the part of a button that its scrolling box shows
  const clip = (e) => { let { left: l, top: t, right: r, bottom: b } = e.getBoundingClientRect(); for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX + s.overflowY)) { const q = p.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); r = Math.min(r, q.right); b = Math.min(b, q.bottom); } } return { l: Math.max(0, l), t: Math.max(0, t), r: Math.min(innerWidth, r), b: Math.min(innerHeight, b) }; };
  const box = all.map((e) => ({ e, ...clip(e) })).filter((x) => x.r - x.l > 4 && x.b - x.t > 4), over = [], cut = [];
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) { const a = box[i], b = box[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (w > 1.5 && h > 1.5) {
      // one box laid over another on purpose (a card over the drawer) hides it: only two that can both be pressed count
      const x = (Math.min(a.r, b.r) + Math.max(a.l, b.l)) / 2, y = (Math.min(a.b, b.b) + Math.max(a.t, b.t)) / 2, seen = (q) => { const e = document.elementFromPoint((q.l + q.r) / 2, (q.t + q.b) / 2); return !!e && (e === q.e || q.e.contains(e)); };
      if (seen(a) && seen(b)) over.push(`${name(a.e)} × ${name(b.e)} (${Math.round(w)}×${Math.round(h)} at ${Math.round(x)},${Math.round(y)})`); } }
  for (const x of box) for (const e of [x.e, ...x.e.querySelectorAll('*')]) { if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue; const s = getComputedStyle(e); if (/^(SELECT|OPTION|INPUT)$/.test(e.tagName) || s.display === 'inline') continue;
    if ((e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) && /hidden|clip/.test(s.overflowX + s.overflowY)) cut.push(`${name(x.e)}: ${e.scrollWidth}×${e.scrollHeight} in ${e.clientWidth}×${e.clientHeight}`);
    const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), q = x.e.getBoundingClientRect(); if (t.width && (t.left < q.left - 1.5 || t.right > q.right + 1.5 || t.top < q.top - 3 || t.bottom > q.bottom + 3)) cut.push(`${name(x.e)}: its words leave the button by ${Math.round(Math.max(q.left - t.left, t.right - q.right, q.top - t.top, t.bottom - q.bottom))} px`); }
  const off = box.filter((x) => { const r = x.e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map((x) => name(x.e)), W = document.documentElement;
  return { n: box.length, over: [...new Set(over)], cut: [...new Set(cut)], off, wide: W.scrollWidth - W.clientWidth };
}
// in the cockpit's page: how bright each G1000 screen is and a mark of its picture
function screensOf() {
  const d = window.__flight.displays, one = (c) => { const g = document.createElement('canvas'); g.width = 64; g.height = 48; const x = g.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 64, 48); const p = x.getImageData(0, 0, 64, 48).data; let lit = 0; for (let i = 0; i < p.length; i += 4) if (p[i] + p[i + 1] + p[i + 2] > 60) lit++;
    const f = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let m = 0; for (let i = 0; i < f.length; i += 16) m = (m * 31 + f[i] + f[i + 1] * 3 + f[i + 2] * 7) | 0; return { lit: lit / (64 * 48), mark: m }; };
  return { pfd: one(d.pfd), mfd: one(d.mfd) };
}

(async () => {
  if (!fs.existsSync(path.join(DIR, 'flight.html'))) { console.log(`FAIL ${DIR}/flight.html missing: run npm run build && node tools/pages/review_book.mjs`); process.exit(1); }
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const C = await circuit(ROOT);
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(DIR, p === '/' ? 'index.html' : p); if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': /\.js$/.test(f) ? 'text/javascript' : 'text/html; charset=utf-8', 'content-security-policy': CSP }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const U = `http://127.0.0.1:${srv.address().port}/`;
  const b = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [size, Z] of Object.entries(SIZES)) {
    if (ONLY.length && !ONLY.includes(size)) continue;
    const t0 = Date.now(), ctx = await b.newContext({ viewport: { width: Z.width, height: Z.height }, isMobile: Z.touch, hasTouch: Z.touch, deviceScaleFactor: SHOTS ? 2 : 1, reducedMotion: 'reduce' }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push('page: ' + String(e.stack || e).slice(0, 300))); pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
    const press = async (loc) => { await loc.scrollIntoViewIfNeeded(); if (Z.touch) await loc.tap(); else await loc.click(); };
    const shot = async (n) => { if (!SHOTS) return; if (!Z.touch) await pg.mouse.move(5, 5); await pg.waitForTimeout(800); await pg.screenshot({ path: path.join(SHOTS, `${size}-${n}.jpg`), type: 'jpeg', quality: 84, timeout: 120000 }); };
    // the standing cockpit is drawn as sharp as the screen (main.js REST_DPR); a machine without a graphics card gives that up, so the picture asks for it
    const still_ = async (n) => { if (!SHOTS) return; const f = inner(); await f.evaluate(() => window.__flight.flight.sharp(true)); await shot(n); await f.evaluate(() => window.__flight.flight.sharp(false)); };
    await pg.goto(U); await pg.waitForFunction('window.birjisUp===1&&document.readyState==="complete"', null, { timeout: 60000 }); await pg.waitForTimeout(1200);
    await pg.evaluate(() => setTab('home')); await pg.waitForSelector('.ck3Home', { timeout: 20000 });
    // ---- 1: in by Home's card
    await press(pg.locator('.ck3Home [data-ck3="explore"]'));
    const inner = () => pg.frames().find((f) => f !== pg.mainFrame() && f.url().startsWith('blob:'));
    for (let i = 0; i < 400 && !(inner() && await inner().evaluate('!!(window.__ck&&window.__ck.state().ready)').catch(() => false)); i++) await pg.waitForTimeout(150);
    const F = inner(); if (!F) { ok(false, `${size}: the cockpit did not open`); await ctx.close(); continue; }
    ok(true, `${size}: Home's card opens the 3D cockpit in the app (${r1((Date.now() - t0) / 1000)} s from the first byte on this software-drawn host)`);
    const ck = () => F.evaluate(() => window.__ck.state()), frame = () => F.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))), still = async () => { await F.waitForFunction(() => !window.__flight.rig.moving, null, { timeout: 30000 }); await F.waitForFunction('window.__flight.flight.world.stats().pending===0', null, { timeout: 90000 }).catch(() => {}); await frame(); await frame(); };
    await still(); const first = await F.evaluate(screensOf), s1 = await ck();
    ok(first.pfd.lit > 0.3 && first.mfd.lit > 0.05, `${size}: both screens are on at the first look (lit part: PFD ${r1(first.pfd.lit * 100)} %, MFD ${r1(first.mfd.lit * 100)} %)`);
    ok(s1.view === 'explore' && s1.held, `${size}: it opens to explore, the aircraft standing (${JSON.stringify(s1)})`);
    const app = await pg.evaluate(() => { const v = (q) => [...document.querySelectorAll(q)].some((e) => e.getClientRects().length), r = CK3.el.getBoundingClientRect(), on = (q) => { const e = document.querySelector(q), k = e && e.getBoundingClientRect(); return k && k.height ? !(k.left < r.right - 1 && k.right > r.left + 1 && k.top < r.bottom - 1 && k.bottom > r.top + 1) : null; };
      return { top: v('.top'), nav: v('#uiNav'), topFree: on('.top'), navFree: on('#uiNav'), tp: document.getElementById('tp').children.length, flat: v('.c7ckpt,#c7ck,.ckwrap,#flyCv,#flyWrap'), w: r.width / innerWidth, h: r.height / innerHeight, tab: S.tab, hash: location.hash }; });
    ok(app.top && app.nav && app.topFree && app.navFree && !app.tp && !app.flat, `${size}: the app's header and navigation stay round it, and the flat cockpit is not under it ${JSON.stringify(app)}`);
    const words = await F.evaluate(() => ({ flat: /القمرة المسط/.test(document.body.innerText), link: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => /c172-cockpit|c172\/cockpit/.test(h)) }));
    ok(!words.flat && !words.link.length, `${size}: no word and no link of the flat cockpit in it ${JSON.stringify(words)}`);
    // the frame, its canvas and its renderer are marked: whatever comes later must find the marks
    await pg.evaluate(() => { CK3.fr._mark = 1; }); await F.evaluate(() => { window._mark = 1; window.__flight.renderer._mark = 1; window.__flight.renderer.domElement._mark = 1; });
    const same = async () => await pg.evaluate(() => CK3.fr && CK3.fr._mark === 1) && await F.evaluate(() => window._mark === 1 && window.__flight.renderer._mark === 1 && document.querySelector('.fl-stage canvas')._mark === 1).catch(() => false);
    const sws = () => F.evaluate((k) => { const s = window.__flight.sys.sw, o = {}; for (const [n, v] of Object.entries(s)) if (typeof v !== 'object') o[n] = v; return { all: o, some: k.filter((x) => x in o).map((x) => `${x}=${o[x]}`).join(' ') }; }, SW);
    const clean = async (n) => { const i = await F.evaluate(layoutOf, { root: '.fl-app' }), o = await pg.evaluate(layoutOf, { root: 'body', skip: '#tp' }); const bad = [...i.over, ...i.cut, ...i.off, ...o.over, ...o.cut];
      ok(!bad.length && i.wide <= 0 && o.wide <= 0, `${size}, ${n}: ${i.n + o.n} buttons, none over another, no words cut, nothing wider than the screen ${bad.slice(0, 6).join(' | ')}${i.wide > 0 || o.wide > 0 ? ` (wider by ${i.wide}, ${o.wide})` : ''}`); };
    // ---- 5 and 6: explore, the drawer closed and open
    ok(await F.evaluate(() => document.querySelector('.fl-panel').hidden) === (size !== 'desk') || size === 'desk', `${size}: the drawer is closed at first`);
    if (!(await F.evaluate(() => document.querySelector('.fl-panel').hidden))) { await press(F.locator('[data-panel]')); await F.waitForFunction(() => document.querySelector('.fl-panel').hidden); }
    await still(); await clean('explore, drawer closed'); await still_('5-explore');
    await press(F.locator('[data-panel]')); await F.waitForFunction(() => !document.querySelector('.fl-panel').hidden); await still(); await pg.waitForTimeout(300);
    const dr = await F.evaluate(() => { const p = document.querySelector('.fl-panel').getBoundingClientRect(); return { w: p.width / innerWidth, h: p.height / innerHeight, W: innerWidth, H: innerHeight }; }), land = dr.W > dr.H;
    ok(land ? dr.w <= DRAWER_PART + 0.002 : dr.h <= SHEET_PART + 0.01, `${size}: the open drawer takes ${r1((land ? dr.w : dr.h) * 100)} % of the cockpit's ${land ? 'width' : 'height'}`);
    const edu = await F.evaluate(() => { const e = document.querySelector('.fl-panel [data-edu]'); if (!e) return ''; e.scrollIntoView({ block: 'end' }); const t = e.getClientRects().length ? e.textContent : ''; e.closest('.fl-panel').scrollTop = 0; return t; });
    ok(edu.includes('للاستخدام التعليمي فقط، وليس للتشغيل أو الصيانة'), `${size}: the education-only notice is in the drawer`);
    await clean('explore, drawer open'); await still_('6-explore-drawer');
    await press(F.locator('[data-panel]')); await F.waitForFunction(() => document.querySelector('.fl-panel').hidden);
    // ---- 3: a few things set by hand, then through the three views and another section
    await F.evaluate((l) => { for (const [k, v] of l) window.__flight.set(k, v); }, BY_HAND);
    const rpm = () => F.evaluate(() => window.__sim.state().rpm); let eng0 = await rpm();
    for (let i = 0; i < 60; i++) { await pg.waitForTimeout(500); const n = await rpm(), calm = Math.abs(n - eng0) < 3; eng0 = n; if (calm && i > 2) break; }   // the engine settles on the new throttle
    const set = await sws(); ok(/avn1=ON.*throttle=0\.2 .*flaps_cmd=10.*land=ON lights\.nav=ON/.test(set.some), `${size}: the switches moved by hand: ${set.some}`); ok(eng0 > 500, `${size}: the engine runs while the cockpit is explored (${Math.round(eng0)} RPM)`);
    const views = []; for (const v of ['fly', 'check', 'explore']) { await press(F.locator(`.fl-views [data-view="${v}"]`)); await F.waitForFunction((x) => window.__ck.state().view === x, v, { timeout: 30000 }); await frame(); const n = await sws(), d = Object.keys(set.all).filter((k) => JSON.stringify(n.all[k]) !== JSON.stringify(set.all[k])); views.push([v, await same(), d.map((k) => `${k}: ${set.all[k]} → ${n.all[k]}`)]); if (v === 'fly') ok((await pg.evaluate(() => S.tab)) === 'fly', `${size}: the app's Flight tab is marked while it flies`); }
    ok(views.every((x) => x[1] && !x[2].length), `${size}: explore, fly, checklist and back: the same frame, canvas and renderer, and every one of ${Object.keys(set.all).length} switches as it was left (${set.some}) ${JSON.stringify(views.filter((x) => !x[1] || x[2].length))}`);
    await pg.evaluate(() => setTab('learn')); await pg.waitForTimeout(500); const away = await pg.evaluate(() => ({ on: CK3.on, vis: getComputedStyle(CK3.el).visibility }));
    await press(pg.locator('#g-ck')); await pg.waitForFunction('CK3.on'); await frame(); const eng1 = await rpm(), back = await sws(), lost = Object.keys(set.all).filter((k) => JSON.stringify(back.all[k]) !== JSON.stringify(set.all[k]));
    ok(!away.on && away.vis === 'hidden' && await same() && !lost.length && Math.abs(eng1 - eng0) < 100, `${size}: a visit to another section and back by «القمرة»: the same cockpit, switches and engine (${Math.round(eng0)} → ${Math.round(eng1)} RPM) ${lost.join(' ')}`);
    // ---- 1 again: the other ways in, the same frame each time
    const ways = [['the Cockpit tab', () => setTab('ckpt'), 'explore'], ['the Flight tab', () => setTab('fly'), 'fly'], ['a lesson’s link', () => c7Cockpit(['flap_lever'], ''), 'explore'], ['the flight’s old start button', () => { FLY.opts.ac = 'c172'; FLY.opts.scn = 'takeoff'; flyStart(); }, 'fly']], went = [];
    for (const [n, f, v] of ways) { await pg.evaluate(() => setTab('home')); await pg.waitForTimeout(150); await pg.evaluate(f); const got = await F.waitForFunction((x) => window.__ck.state().view === x && window.__ck.state().ready, v, { timeout: 30000 }).then(() => true, () => false); if (!got || !(await pg.evaluate(() => CK3.on && !document.getElementById('tp').children.length)) || !(await same())) went.push(n); }
    ok(!went.length, `${size}: ${ways.map((w) => w[0]).join(', ')} open the same cockpit ${went.join(', ')}`);
    // a picture of the flight as it runs: the pause between the script's steps is lifted for it, and the flight put back where it was
    const flying = async (n) => { if (!SHOTS) return; await F.evaluate(() => { window._z = window.__sim.serialize(); window.__flight.flight.sharp(true); window.__sim.resume(); }); await shot(n); await F.evaluate(() => { window.__flight.flight.sharp(false); window.__sim.pause(); window.__sim.restore(window._z); window.__sim.events(); }); };
    // ---- 1–4 of the brief: the runway, the take-off, level flight, the approach and the landing
    await pg.evaluate(() => { setTab('home'); ck3Open({ view: 'fly', start: 'lineup' }); }); await F.waitForFunction(() => { const s = window.__ck.state(); return s.view === 'fly' && s.start === 'lineup' && s.ready && !s.held; }, null, { timeout: 60000 }); await still();
    await F.evaluate(() => window.__sim.pause()); await pg.waitForTimeout(3200); await frame();   // the first words over the scene have gone
    const run0 = await F.evaluate(screensOf); ok(run0.pfd.lit > 0.3 && run0.mfd.lit > 0.05, `${size}: on the runway, ready to go, both screens are on`);
    await clean('on the runway'); await flying('1-runway');
    await F.addScriptTag({ content: C.lib }); await F.evaluate(`(${circuitScript})(${JSON.stringify(C.CFG)})`);
    const look = async (n, name, wait = 0) => { await still(); if (wait) await pg.waitForTimeout(wait); await frame(); const v = await F.evaluate(screensOf), s = await F.evaluate(() => { const x = window.__sim.state(); return { kias: Math.round(window.__flight.P.kiasFromKcas(x.kcas, x.flaps_deg)), agl: Math.round(x.agl_ft), vs: Math.round(x.vs_fpm), pitch: Math.round(x.pitch * 10) / 10, roll: Math.round(x.roll * 10) / 10 }; }); await clean(name); await flying(n); return { ...v, s }; };
    const seen = {}; let r = { phase: 'takeoff', done: false }, guard = 0;
    while (!r.done && guard++ < 2500) { r = await F.evaluate((k) => window.__circuit.run(k), seen.level ? (r.phase === 'final' ? 15 : 150) : r.phase === 'takeoff' ? 5 : 60);
      if (!seen.off && r.phase === 'takeoff' && r.agl_ft > 25) seen.off = await look('2-takeoff', 'taking off');
      if (!seen.level && r.phase === 'downwind') { const x = await F.evaluate(() => { const s = window.__sim.state(); return Math.abs(s.vs_fpm) < 80 && Math.abs(s.roll) < 2 && Math.abs(((s.hdg - 90 + 540) % 360) - 180) < 3; }); if (x) seen.level = await look('3-level', 'level flight'); }
      if (!seen.app && r.phase === 'final' && r.agl_ft < 260 && r.agl_ft > 60) seen.app = await look('4-approach', 'on the approach');
      if (!seen.land && r.phase === 'rollout') seen.land = await look('4b-landing', 'after the touchdown'); }
    const E = await F.evaluate(() => JSON.parse(JSON.stringify({ crash: window.__circuit.S.crash, td: window.__circuit.S.td, stop: window.__circuit.S.stop })));
    ok(seen.off && seen.level && seen.app && seen.land && !E.crash && E.td && E.stop, `${size}: flown from the runway to a full stop inside the app: taking off ${JSON.stringify(seen.off && seen.off.s)}, level ${JSON.stringify(seen.level && seen.level.s)}, approach ${JSON.stringify(seen.app && seen.app.s)} ${E.crash || ''}`);
    const marks = [run0, seen.off, seen.level, seen.app].filter(Boolean); ok(marks.length === 4 && new Set(marks.map((m) => m.pfd.mark)).size === 4 && new Set(marks.map((m) => m.mfd.mark)).size === 4 && marks.every((m) => m.pfd.lit > 0.3 && m.mfd.lit > 0.05), `${size}: both screens stay on and show new numbers at every stage of it`);
    ok(await same(), `${size}: after the whole flight it is still the first frame, canvas and renderer`);
    ok(!errs.length, `${size}: no error in the console in the six states ${errs.slice(0, 4).join(' | ')}`);
    console.log(`  ${size}: ${Math.round((Date.now() - t0) / 1000)} s`); await ctx.close();
  }
  await b.close(); srv.close(); oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x));
  console.log(fails.length ? `ONE COCKPIT FAILED: ${fails.length}` : `ONE COCKPIT OK: ${oks.length} checks`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { oks.forEach((x) => console.log('ok  ', x)); fails.forEach((x) => console.log('FAIL', x)); console.error(e); process.exit(1); });
