// The site shows one aircraft, the Cessna 172, and speaks to aviation students (the owner, prompt 4, 2026-12-23). What a student meets, on
// the site's page (dist/site) and on the full Claude copy (dist/claude), in Arabic and in English, on a phone and on a computer: no name of
// the A380, 747 or 737 and none of the old words for the audience in anything visible or read aloud, in every tab; no selector; the
// airliners' tabs closed; search, counters, lesson and part of the day; the flight form; old links and old saved state that name an airliner.
// The library lessons about other aircraft are hidden (tests/hidden_lessons_test.js); the shown ones get their Cessna example batch by batch
// (prompt 5): the lesson opened by the Lessons tab is scanned here, the others are not yet.
// usage: node tests/one_aircraft_test.js      (after npm run build && node tools/pages/review_book.mjs)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const CNT = require('./lib/counts.cjs');
const ROOT = path.dirname(__dirname), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const JET = 'A380|\\b747|\\b737|Airbus|Boeing|بوينغ|بوينج|إيرباص|ايرباص';
const OLD = 'مهندسي الطيران|مهندسي الطائرات|لمهندسي|الطلبة والمهندسين|والطيارين|للطيارين|اسأل المهندس|Ask the engineer|aircraft engineers|أربع طائرات|four aircraft|الطائرات التفاعلية|Interactive (3D )?aircraft';
const ME = { user: { email: 't@example.com', name: '', paidUntil: 0, active: false, admin: false, google: false, password: true }, config: {} };
const OLDSTATE = { 'atlas-fly-opts': JSON.stringify({ ac: 'a380', scn: 'approach' }), 'atlas-lastpart': 'eng_fan', 'atlas-fav': JSON.stringify(['p:eng_fan', 'p:c7_wing']), 'atlas-notes': JSON.stringify({ 'p:eng_fan': 'ملاحظتي القديمة' }), 'atlas-fly-best': '{"st":2,"sink":420}',
  'birjis-xp': JSON.stringify({ xp: 120, aw: { 'landac:b737': 1, 'land:1': 1, 'c7land:c172': 1 } }), 'atlas-amm': JSON.stringify({ view: 'tasks' }) };
(async () => {
  const serve = (dir) => new Promise((ok) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(dir, p);
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => ok(s)); });
  const S1 = await serve(ROOT + '/dist/site'), S2 = await serve(ROOT + '/dist/claude'), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let n = 0; const fails = [], ok = (c, m) => { n++; if (!c) { fails.push(m); console.log('  ✗ ' + m); } return c; };
  const scan = (pg) => pg.evaluate(([J, O]) => { const R = new RegExp(J + '|' + O, 'i'), out = [], vis = (e) => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && e.getClientRects().length > 0; };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) { const e = t.parentElement; if (e && !/SCRIPT|STYLE|NOSCRIPT/.test(e.tagName) && R.test(t.data) && vis(e)) out.push(t.data.trim().slice(0, 110)); }
    document.querySelectorAll('[aria-label],[placeholder],[title],[alt]').forEach((e) => ['aria-label', 'placeholder', 'title', 'alt'].forEach((a) => { const v = e.getAttribute(a); if (v && R.test(v) && vis(e)) out.push('@' + a + ' ' + v.slice(0, 100)); }));
    if (R.test(document.title)) out.push('title: ' + document.title); return out; }, [JET, OLD]);
  const page = async (srv, w, lang, q = '', state = null, user = null, vis = null) => { const c = await b.newContext({ viewport: { width: w, height: w < 900 ? 844 : 800 }, isMobile: w < 900, hasTouch: w < 900, reducedMotion: 'reduce' }), pg = await c.newPage(), errs = [], asked = [];
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); }); pg.on('request', (r) => asked.push(r.url().replace(/^https?:\/\/[^/]+/, '')));
    await pg.route('**/api/**', (r) => r.request().url().includes('/api/auth/me') ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user ? { ...ME, user: { ...ME.user, ...user } } : ME) }) : r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
    if (state) await pg.addInitScript((o) => { try { if (!sessionStorage.getItem('sd')) { sessionStorage.setItem('sd', '1'); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); } } catch (e) {} }, state);
    if (vis) await pg.addInitScript((v) => { window.BIRJIS_VIS = v; }, vis);
    await pg.goto(`http://127.0.0.1:${srv.address().port}/${q}`, { waitUntil: 'load' }); await pg.waitForFunction('typeof setTab==="function"&&typeof S!=="undefined"&&typeof bwClose==="function"', null, { timeout: 60000 }); await pg.waitForTimeout(1200);
    await pg.evaluate((l) => { try { if (BW.open) bwClose(); } catch (e) {} if (l === 'en') ilSetLang('en'); }, lang); await pg.waitForTimeout(500); return { c, pg, errs, asked }; };

  const whole = async (srv, name, w, lang) => { const T = `${name} ${lang} ${w}px`, { c, pg, errs, asked } = await page(srv, w, lang), en = lang === 'en';
    const tabs = await pg.evaluate(() => [...document.querySelectorAll('[role=tab][data-tab]')].map((t) => t.dataset.tab)), bad = [], closed = [];
    for (const t of tabs) { await pg.evaluate((x) => setTab(x), t); await pg.waitForTimeout(250); const at = await pg.evaluate('S.tab'); if (at !== t) { closed.push(t); continue; } (await scan(pg)).forEach((h) => bad.push(t + ': ' + h)); }
    ok(!bad.length, `${T}: no airliner and no old word for the audience in the ${tabs.length - closed.length} open tabs ${JSON.stringify([...new Set(bad)].slice(0, 8))}`);
    ok(closed.sort().join() === 'ctl,mat,sim' && await pg.evaluate(() => ['ctl', 'mat', 'sim'].every((t) => { const e = document.querySelector(`[role=tab][data-tab="${t}"]`); return e && e.hidden; })), `${T}: the airliners' three tabs are closed and hidden (${closed})`);
    ok(await pg.evaluate(() => { const s = document.querySelector('.top .seg'); return S.ac === 'c172' && !!s && s.hidden && [...s.querySelectorAll('button')].map((x) => x.dataset.ac).join() === 'c172'; }), `${T}: the Cessna is the aircraft, with no selector`);
    // Home: the tiles count what this copy shows
    await pg.evaluate('setTab("home")'); await pg.waitForTimeout(400);
    const H = await pg.evaluate(() => ({ tiles: [...document.querySelectorAll('.uiStats [data-uicnt]')].map((x) => +x.dataset.uicnt), hero: [...document.querySelectorAll('.idHero [data-uicnt],.idSec [data-uicnt]')].map((x) => +x.dataset.uicnt), sec: document.querySelectorAll('.secv2c').length, secT: (document.querySelector('.secv2c') || {}).innerText || '', h: !!document.querySelector('.secv2h'),
      les: Object.keys(LESSONS).reduce((a, k) => a + LESSONS[k].filter((l, i) => c7lShown(k, i)).length, 0), books: Object.keys(LESSONS).filter((k) => LESSONS[k].some((l, i) => c7lShown(k, i))).length, c7: ['c7e', 'c7p'].reduce((a, k) => a + LESSONS[k].filter((l, i) => c7lShown(k, i)).length, 0), parts: Object.keys(PARTS).filter((k) => PARTS[k].only === 'c172').length }));
    ok(H.parts === CNT.PARTS && H.tiles.join() === [H.parts, H.les, H.books].join(), `${T}: the Home tiles are counted from what shows ${JSON.stringify(H.tiles)} = ${[H.parts, H.les, H.books]}`);
    ok(H.sec === 1 && !H.h && (H.c7 ? H.secT.includes(String(H.c7)) : !H.secT.includes(String(CNT.LESSONS))) && H.secT.includes(String(CNT.PARTS)), `${T}: one card, the Cessna's, with this copy's own numbers ${JSON.stringify(H.secT.slice(0, 120))}`);
    // the part and the lesson of the day, two years of days; the daily plan
    const D = await pg.evaluate(() => { const o = Date.now, t0 = o.call(Date), p = new Set(), l = new Set(); try { for (let d = 0; d < 730; d++) { Date.now = () => t0 + d * 864e5; const a = uiPartOfDay(), z = uiLessonOfDay(); p.add(PARTS[a && a.id || a] ? PARTS[a && a.id || a].only || 'jet' : 'none'); l.add(/^c7/.test(z.b) ? 'c7' : 'lib'); } } finally { Date.now = o; } return { p: [...p], l: [...l], plan: [...new Set(nextLessons(5).map((x) => (/^c7/.test(x[0]) ? 'c7' : 'lib')))] }; });
    ok(D.p.join() === 'c172' && D.l.join() === (H.c7 ? 'c7' : 'lib') && D.plan.join() === (H.c7 ? 'c7' : 'lib'), `${T}: the part of the day is the Cessna's on 730 days, the lesson of the day and the plan too where this copy shows its lessons ${JSON.stringify(D)}`);
    // search
    for (const [q, want] of [['747', 0], ['A380', 0], ['737', 0], ['winglet', 0], [en ? 'engine' : 'محرك', 1]]) { await pg.evaluate('setTab("parts")'); await pg.waitForSelector('#uiPq'); await pg.fill('#uiPq', q);
      await pg.waitForFunction((x) => UIP.q === x && /نتيجة|لا نتائج|results?/i.test((document.querySelector('#tp .uiHd') || {}).innerText || ''), q, { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(150);
      const r = await pg.evaluate(() => [...document.querySelectorAll('#tp .uiList [data-pick]')].map((e) => e.dataset.pick)), none = await pg.evaluate(() => /لا نتائج|No results/i.test(document.getElementById('tp').innerText)); await pg.fill('#uiPq', '');
      ok((want ? r.length > 0 : !r.length && none) && r.every((id) => /^c7_/.test(id)), `${T}: the search «${q}» lists ${want ? 'only Cessna parts' : 'nothing'} (${r.length})`); }
    // the drawn cockpit and the app's old flight, behind ?flat=1: their words, and the flight form
    const fl = await page(srv, w, lang, '?flat=1'), fbad = []; for (const t of ['ckpt', 'fly']) { await fl.pg.evaluate((x) => setTab(x), t); await fl.pg.waitForTimeout(400); (await scan(fl.pg)).forEach((h) => fbad.push(t + ': ' + h)); }
    ok(!fbad.length && await fl.pg.evaluate(() => S.tab === 'fly' && document.getElementById('tp').innerText.length > 200), `${T}: no airliner in the drawn cockpit and the old flight ${JSON.stringify([...new Set(fbad)].slice(0, 5))}`);
    ok(await fl.pg.evaluate(() => FLY.opts.ac === 'c172' && !document.querySelector('[data-fo="ac"]') && !lvMissions().some((m) => m.jet) && lvMissions().length > 0), `${T}: the flight form is the Cessna's, with no aircraft to choose and no airliner mission`);
    ok(!asked.concat(fl.asked).some((u) => /b737|a380|b747/i.test(u)), `${T}: nothing of an airliner is asked for`); ok(!errs.length && !fl.errs.length, `${T}: no error ${JSON.stringify(errs.concat(fl.errs).slice(0, 3))}`); await fl.c.close(); await c.close(); };

  // old links and an old student's saved work: the Cessna opens, nothing saved is changed, and a note on an airliner part is still readable
  const old = async (srv, name) => { for (const q of ['?ac=a380', '?ac=b737&tab=ctl', '?ac=b747&tab=mat', '?ac=b737&tab=fly']) { const { c, pg, errs } = await page(srv, 390, 'ar', q); const r = await pg.evaluate('({ac:S.ac,tab:S.tab})');
      ok(r.ac === 'c172' && !['ctl', 'mat', 'sim'].includes(r.tab) && !errs.length && !(await scan(pg)).length, `${name}: the old link ${q} opens the Cessna ${JSON.stringify(r)} ${errs}`); await c.close(); }
    const { c, pg, errs } = await page(srv, 390, 'ar', '', OLDSTATE), bad = [];
    for (const t of ['home', 'parts', 'dash', 'fly', 'amm', 'review', 'notes']) { await pg.evaluate((x) => setTab(x), t); await pg.waitForTimeout(300); (await scan(pg)).forEach((h) => bad.push(t + ': ' + h)); }
    await pg.evaluate('setTab("dash")'); await pg.waitForTimeout(300);
    const r = await pg.evaluate((keys) => ({ ac: S.ac, note: /ملاحظتي القديمة/.test(document.getElementById('tp').innerText), open: !!document.querySelector('#tp [data-dpart="eng_fan"]'), fav: !!document.querySelector('#tp .dfav[data-dpart="c7_wing"]'), st: Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])) }), Object.keys(OLDSTATE));
    ok(!bad.length, `${name}: an old student's saved airliner shows nowhere ${JSON.stringify(bad.slice(0, 5))}`);
    ok(r.ac === 'c172' && r.note && !r.open, `${name}: the old note keeps its text, with no door to the hidden part ${JSON.stringify([r.ac, r.note, r.open])}`);
    ok(['atlas-fav', 'atlas-notes', 'atlas-fly-best'].every((k) => r.st[k] === OLDSTATE[k]) && ['landac:b737', 'land:1'].every((k) => JSON.parse(r.st['birjis-xp']).aw[k]), `${name}: the saved work is as it was ${JSON.stringify(r.st)}`); ok(!errs.length, `${name}: old state, no error ${errs}`);
    // the first tap in the flight form keeps the saved aircraft and its start beside the Cessna's, and they come back if it is shown again
    // (that form is behind ?flat=1; the page above has shown that the 3D cockpit leaves the saved flight alone)
    const ff = await page(srv, 390, 'ar', '?flat=1', OLDSTATE), fp = ff.pg; await fp.evaluate('setTab("fly")'); await fp.waitForTimeout(300); await fp.evaluate(() => document.querySelector('#tp [data-fo="time"][aria-pressed="false"]').click());
    const kept = await fp.evaluate('localStorage.getItem("atlas-fly-opts")'), K = JSON.parse(kept); await ff.c.close(); await c.close();
    ok(K.ac === 'c172' && K.was && K.was.ac === 'a380' && K.was.scn === 'approach', `${name}: a tap in the flight form keeps the saved aircraft ${kept}`);
    const z = await page(srv, 390, 'ar', '', { 'atlas-fly-opts': kept }, null, ['a380', 'b747', 'b737', 'c172']), Z = await z.pg.evaluate('({ac:FLY.opts.ac,scn:FLY.opts.scn,was:FLY.opts.was})'); await z.c.close();
    ok(Z.ac === 'a380' && Z.scn === 'approach' && !Z.was, `${name}: and it is back when the airliners are shown again ${JSON.stringify(Z)}`); };

  // an account whose code opened the hidden sections: they are one thing, the library, which the Cessna's code opens too: open until the latest end (in the app and on /account/)
  const day = (d) => new Date(Date.now() + d * 864e5).toISOString(), E = (d) => ({ live: true, forever: false, expires_at: day(d) });
  const library = async () => { for (const [ent, ban, what, by, rows] of [[{ 1: E(300), 2: E(3), 3: E(200) }, 0, 'the Cessna stays open longest', 1, 2], [{ 2: E(3), 3: E(200) }, 0, 'one of the two ends soon', 3, 1], [{ 2: E(3), 3: E(3) }, 1, 'both end soon', 3, 1]]) for (const lang of ['ar', 'en']) {
      const { c, pg, errs } = await page(S1, 390, lang, '', null, { ent }), A = await pg.evaluate((by) => { const b = (document.getElementById('acBan') || {}).textContent || ''; acOpen(); return { b, rows: [...document.querySelectorAll('#acDlg .acState span')].map((x) => x.textContent), lib: acDate(ACCT.user.ent[by].expires_at) }; }, by), L = A.rows.filter((x) => /دروس المكتبة|Library lessons/.test(x));
      ok(A.rows.length === rows && L.length === 1 && L[0].includes(A.lib) && !/The The|lessons (is|section)/.test(A.b + A.rows), `library, ${what} (${lang}): one line, with the later end ${JSON.stringify(A.rows)}`);
      ok(ban ? /(دروس المكتبة ينقفل بعد 3 أيام|Library lessons: closes in 3 days)/.test(A.b) : !A.b, `library, ${what} (${lang}): ${ban ? 'one reminder' : 'no reminder, it stays open'} «${A.b.slice(0, 90)}»`); ok(!errs.length, `library ${lang}: no error ${errs}`); await c.close(); }
    for (const [ent, k, by] of [[{ 1: E(300), 2: E(3), 3: E(3) }, 0, 1], [{ 1: { live: false, expires_at: day(-5) }, 2: E(3), 3: E(200) }, 0, 3], [{ 2: E(3), 3: E(3) }, 1, 3], [{ 1: E(300), 3: { live: false, expires_at: day(-5) } }, 0, 1]]) { const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), pg = await c.newPage(), notices = [2, 3].filter((s) => ent[s] && ent[s].live && Date.parse(ent[s].expires_at) < Date.now() + 30 * 864e5).map((s) => ({ section_id: s, days_left: 3, expires_at: ent[s].expires_at }));
      await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/auth\/me/.test(r.request().url()) ? { ...ME, user: { ...ME.user, ent } } : { email: 't@example.com', ent, notices, progress: {}, sections: [{ id: 1, name_ar: 'سيسنا 172', path: '/c172', summary_ar: 'x' }] }) }));
      await pg.goto(`http://127.0.0.1:${S1.address().port}/account/`); await pg.waitForSelector('#redeem'); const r = await pg.evaluate(() => ({ warn: document.querySelectorAll('#account .callout.warn').length, cards: document.querySelectorAll('#account [data-sec]').length, lib: [...document.querySelectorAll('#account [data-sec]')].at(-1).innerText, j: document.getElementById('journey').innerText, all: Object.keys(BIRJIS_PARTS).length }));
      const last = new Date(ent[by].expires_at); ok(r.warn === k && /مفتوح حتى/.test(r.lib) && r.cards === 2 && r.lib.includes('دروس المكتبة') && new RegExp('\\b' + last.getUTCDate() + '\\b').test(r.lib), `/account/: the library once, until the latest end, ${k} reminder ${JSON.stringify(r)}`);
      ok(r.j.replace(/\s+/g, ' ').includes('/ ' + r.all), `/account/: the parts found are out of the parts shown ${r.all}`); await c.close(); } };

  // the site's own pages: the menu, the words, the hub at both sizes
  const pages = async () => { for (const [w, list] of [[390, ['/c172/', '/c172/lessons/', '/account/', '/about/']], [1280, ['/c172/parts/', '/c172/cockpit/?flat=1', '/c172/flight/?solo=1', '/credits/', '/contact/', '/404.html']]]) for (const p of list) { const c = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' }), pg = await c.newPage();
      await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: null }) })); await pg.goto(`http://127.0.0.1:${S1.address().port}${p}`); await pg.waitForTimeout(900);
      const bad = await scan(pg), nav = await pg.evaluate(() => [...document.querySelectorAll('.nav a')].map((a) => a.getAttribute('href')).join()), ds = await pg.evaluate(() => [...document.querySelectorAll('meta[name=description],meta[property^="og:"]')].map((m) => m.content).join(' '));
      ok(!bad.length && nav === '/,/c172/' && !new RegExp(JET + '|' + OLD, 'i').test(ds), `site ${p} ${w}px: the Cessna alone, to aviation students ${JSON.stringify(bad.slice(0, 3))} ${nav}`); await c.close(); } };
  await Promise.all([(async () => { await whole(S1, 'site', 390, 'ar'); await whole(S1, 'site', 1280, 'en'); })(), (async () => { await whole(S2, 'claude', 1280, 'ar'); await whole(S2, 'claude', 390, 'en'); })(), (async () => { await old(S1, 'site'); await pages(); await library(); })()]);
  await old(S2, 'claude'); await b.close(); S1.close(); S2.close();
  console.log(fails.length ? `ONE AIRCRAFT FAILED: ${fails.length} of ${n}` : `ONE AIRCRAFT OK (${n} checks)`); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
