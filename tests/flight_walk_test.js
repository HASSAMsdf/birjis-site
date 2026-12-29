// The preflight walk-around on /c172/flight/ in Chromium (SwiftShader) (Phase 6, M7; decision ق166; docs/flight-contract.md «Phase 6,
// lane B part 2»). A subscriber (stubbed /api/auth/me) opens #fly-ramp_cold at 1280x800 with the mouse and at 844x390 (a phone on its
// side) with touch, both at deviceScaleFactor 2:
//   - the walk button sits in the flight bar on the ground with the engine stopped (≥ 44 px); a real tap opens the walk: the chase
//     camera on foot, the controls overlay off, the covers of a parked aircraft and one defect planted (sim/walkaround.js), the
//     chocks and tie-downs holding the wheels (the loop's chocks) and the pitot cover blocking the pitot (sys.out.fail.pitot_blocked)
//   - all eight items planted (walk.setItems), area by area by the bar's «next» button: every point of the area is a marker of at
//     least 44 px inside the stage, the element at its centre is the marker, and a real tap opens its card (title, the paid words
//     from GET /api/cockpit/1 — placeholders here, never the paid text — the fuel sample and the dipstick drawings), inside the stage
//     and over no marker; the covers seen on the model (the props' pixels: the same frame with and without them); each item's action
//     by its button, the rest «سليم»; the walk_mark / walk_act events
//   - removing the chocks and the tie-downs frees the wheels (the loop's chocks off only once the last of them is gone), removing the
//     pitot cover and clearing the opening clears pitot_blocked; the result: every point marked, every item found, none missed
//   - «إنهاء الجولة»: back in the seat, the overlay back; no console error, no request to another host
// Frame times under SwiftShader are not GPU numbers. Stubs: /api/auth/me, /api/progress, /api/cockpit/1.
// usage: node tests/flight_walk_test.js  (FLIGHT_SHOTS=<dir> keeps the shots; run it under flock with the other browser tests)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), url = require('url');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }

const ROOT = path.dirname(__dirname), SITE = path.join(ROOT, 'dist/site');
const SHOTS = process.env.FLIGHT_SHOTS || path.join(os.tmpdir(), 'birjis-flight-shots');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.bin': 'application/octet-stream' };
const PAID_ME = { user: { email: 'pilot', ent: { 1: { live: true, expires_at: '2099-01-01T00:00:00Z' } } }, config: {} };
const SIZES = [{ w: 1280, h: 800, touch: false }, { w: 844, h: 390, touch: true }];
const { SOLO, go, reveal } = require('./lib/ck_page.cjs');
const oks = [], fails = [];
const ok = (c, m) => (c ? oks : fails).push(m);

(async () => {
  const W = await import(url.pathToFileURL(path.join(ROOT, 'sim/walkaround.js')).href);
  const { AREAS, POINTS, ITEMS, ITEM_IDS } = W;
  // the paid words as placeholders: the field names of content/c172/cockpit-modes.json flight_walk, the public ids of sim/walkaround.js
  // the placeholders are as long as the paid words (a check is 34 to 148 letters, the rest 12 to 75): a card on a phone is judged with a
  // real height
  const LONG = ' كلمات بديلة بطول الكلام الأصلي حتى تُقاس البطاقة كما يراها الطيار على شاشة الجوال فعلاً';
  const PH = { check: (id) => `فحص تجريبي ${id}` + LONG, ok: 'حالة تجريبية سليمة' + LONG.slice(0, 27), seen: (i) => `مشهد تجريبي ${i}` + LONG.slice(0, 27), why: (i) => `سبب تجريبي ${i}` + LONG.slice(0, 50) };
  const STUB = { flight_walk: { walk_intro_ar: 'مقدمة تجريبية', walk_intro_en: 'Placeholder intro', points: {}, items: {} } };
  for (const p of POINTS) STUB.flight_walk.points[p.id] = { walk_check_ar: PH.check(p.id), walk_check_en: `Placeholder check ${p.id}`, walk_ok_ar: PH.ok, walk_ok_en: 'Placeholder fine' };
  for (const i of ITEM_IDS) STUB.flight_walk.items[i] = { walk_seen_ar: PH.seen(i), walk_seen_en: `Placeholder seen ${i}`, walk_why_ar: PH.why(i), walk_why_en: `Placeholder why ${i}` };
  const COVERS = ITEM_IDS.filter((i) => ITEMS[i].kind === 'cover'), DEFECTS = ITEM_IDS.filter((i) => ITEMS[i].kind === 'defect');
  const HOLDERS = ITEM_IDS.filter((i) => ITEMS[i].effect && ITEMS[i].effect.hold), PITOT = ITEM_IDS.filter((i) => ITEMS[i].effect && ITEMS[i].effect.fail === 'pitot_blocked');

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
    const errs = [], far = []; let ck = 0;
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
    pg.on('pageerror', (e) => errs.push('page: ' + String(e.stack || e).slice(0, 400)));
    pg.on('request', (q) => { const u = q.url(); if (!u.startsWith(U) && !/^(data|blob|about):/.test(u)) far.push(u.slice(0, 120)); });
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PAID_ME) }));
    await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
    await pg.route('**/api/cockpit/1', (r) => { ck++; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ modes: STUB, facts: {} }) }); });
    const ev = (f, a) => pg.evaluate(f, a);
    // a real press at an element's centre: the mouse, or a finger on the phone
    const press = async (x, y) => { if (sz.touch) await pg.touchscreen.tap(x, y); else await pg.mouse.click(x, y); };
    const pressSel = async (sel) => { if (sel !== '[data-panel]') await reveal(pg, sel, pressSel); const bb = await pg.locator(sel).first().boundingBox(); if (!bb) return false; await press(bb.x + bb.width / 2, bb.y + bb.height / 2); return true; };
    const frames = async (n = 3) => { const f0 = await ev(() => window.__flight.state().frames); await pg.waitForFunction((f) => window.__flight.state().frames >= f, f0 + n, { timeout: 30000 }).catch(() => {}); };
    try {
      await pg.goto(U + SOLO);
      await pg.waitForFunction('window.__ck && window.__flight', null, { timeout: 90000 });
      await go(pg, { view: 'fly', start: 'ramp_cold' });   // its frames go on: a held scene draws only what changed
      await pg.waitForFunction('window.__flight && window.__flight.ready && window.__ck.state().start === "ramp_cold"', null, { timeout: 90000 });
      await pg.waitForFunction('window.__flight.state().fly.world.pending === 0', null, { timeout: 90000 }).catch(() => {});
      await frames(3);
      // ---- the walk button: on the ground, engine stopped
      await reveal(pg, '[data-walk]', pressSel);
      const btn = await ev(() => { const e = document.querySelector('[data-walk]'); const r = e.getBoundingClientRect(); return { hidden: e.hidden, w: r.width, h: r.height, rpm: window.__flight.sys.out.eng.rpm, chocks: window.__sim.state().chocks }; });
      ok(!btn.hidden && btn.w >= 44 && btn.h >= 44, `${tag} the walk button at a cold ramp start (${Math.round(btn.rpm)} RPM): shown, ${btn.w}x${btn.h} px`);
      await pressSel('[data-walk]');
      await pg.waitForFunction('window.__flight.walk && window.__flight.walk.isOpen', null, { timeout: 10000 }).catch(() => {});
      await frames(4);
      const o0 = await ev(() => { const F = window.__flight, wk = F.walk, c = document.querySelector('.fl-ctl');
        return { open: wk.isOpen, cam: F.state().fly.cam, pressed: document.querySelector('[data-walk]').getAttribute('aria-pressed'), items: wk.items(), holds: wk.holds(), chocks: window.__sim.state().chocks, pitot: F.sys.out.fail.pitot_blocked, ctl: !c || c.hidden, area: wk.area }; });
      const planted = o0.items.filter((i) => DEFECTS.includes(i));
      ok(o0.open && o0.cam === 'chase' && o0.pressed === 'true' && o0.ctl && o0.area === 0, `${tag} a tap on the walk button: open ${o0.open}, camera ${o0.cam}, pressed ${o0.pressed}, the controls overlay off ${o0.ctl}, first area ${o0.area}`);
      ok(COVERS.every((i) => o0.items.includes(i)) && planted.length === 1, `${tag} the free flight's walk: the ${COVERS.length} covers and one defect planted (${planted.join(', ')})`);
      ok(o0.holds.wheels && o0.chocks && o0.pitot === true, `${tag} the covers hold: the wheels (loop chocks ${o0.chocks}) and the pitot blocked (${o0.pitot})`);
      ok(ck >= 1, `${tag} the card words asked of GET /api/cockpit/1 (${ck} requests)`);
      // ---- closed without acting (review B-3): what the covers hold stays applied, so the close tells what is still on the
      // aircraft and the walk button keeps the count; then the walk-around opens again for the rest of the test
      await pressSel('[data-wend]'); await frames(4);
      const lf = await ev(() => { const t = document.querySelector('.fl-toast'), b = document.querySelector('[data-walk]');
        return { open: window.__flight.walk.isOpen, toast: t && 'on' in t.dataset ? t.textContent : '', left: b.dataset.left || '', label: b.textContent.trim(), hidden: b.hidden, chocks: window.__sim.state().chocks }; });
      const LEFT_NAMES = ['غطاء أنبوب البيتوت', 'حواجز العجلة', ...POINTS.filter((p) => /tiedown/.test(p.id)).map((p) => p.name_ar)];
      ok(!lf.open && lf.chocks && /ما زال على الطائرة/.test(lf.toast) && LEFT_NAMES.every((n) => lf.toast.includes(n)),
        `${tag} the walk closed with the covers on (the wheels held ${lf.chocks}): the toast «${lf.toast}»`);
      ok(!lf.hidden && lf.left === String(COVERS.length) && lf.label.includes(String(COVERS.length)),
        `${tag} the walk button keeps the count: data-left ${lf.left}, «${lf.label}»`);
      if (!sz.touch) await pg.screenshot({ path: path.join(SHOTS, `walk-${tag}-0-left.png`) });
      await pressSel('[data-walk]');
      await pg.waitForFunction('window.__flight.walk && window.__flight.walk.isOpen', null, { timeout: 10000 }).catch(() => {});
      await frames(4);
      // the area arrows point the RTL way: «السابقة» at the inline start (right) points right, «التالية» at the end points left
      // (the arrow is written as in English and base.css's .dir-icon mirrors it in RTL)
      const arw = await ev(() => { const look = (sel) => { const b = document.querySelector(sel), i = b.querySelector('.dir-icon'), r = b.getBoundingClientRect();
          const m = getComputedStyle(i).transform, flip = /^matrix\(-1,/.test(m), g = i.textContent.trim(); return { x: r.x + r.width / 2, g, flip, shows: flip ? (g === '←' ? '→' : g === '→' ? '←' : g) : g }; };
        return { dir: getComputedStyle(document.querySelector('.fl-walk-bar')).direction, prev: look('[data-wprev]'), next: look('[data-wnext]') }; });
      ok(arw.dir === 'rtl' && arw.prev.x > arw.next.x && arw.prev.shows === '→' && arw.next.shows === '←',
        `${tag} the area arrows: ${arw.dir}, previous at x ${Math.round(arw.prev.x)} shows ${arw.prev.shows} (written ${arw.prev.g}), next at x ${Math.round(arw.next.x)} shows ${arw.next.shows} (written ${arw.next.g})`);
      // ---- every item, area by area
      const set = await ev((ids) => window.__flight.walk.setItems(ids), ITEM_IDS); await frames(3);
      ok(JSON.stringify(set) === JSON.stringify(ITEM_IDS), `${tag} setItems: all ${set.length} items planted`);
      await ev(() => window.__flight.walk.events());
      let shotN = 0;
      for (const [ai, A] of AREAS.entries()) {
        if (ai > 0) { await pressSel('[data-wnext]'); await frames(4); }
        const at = await ev(() => ({ area: window.__flight.walk.area, name: document.querySelector('[data-warea]').textContent }));
        ok(at.area === ai, `${tag} area ${ai + 1} «${at.name}» (${A.id}) by the bar's button`);
        // the covers on the model here: the props' pixels (the same frame with and without them)
        const here = POINTS.filter((p) => p.area === A.id), coversHere = here.flatMap((p) => p.items).filter((i) => COVERS.includes(i));
        if (coversHere.length) {
          const px = await ev(() => {
            const F = window.__flight, g = F.flight.exterior.root.getObjectByName('walk-props'), cv = F.renderer.domElement, w = cv.width, h = cv.height;
            if (!g) return { n: -1 };
            const grab = () => { F.render(); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(cv, 0, 0); return x.getImageData(0, 0, w, h).data; };
            window.__sim.pause();
            const a = grab(); g.visible = false; const n = grab(); g.visible = true; grab();
            window.__sim.resume();
            let d = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - n[i]) + Math.abs(a[i + 1] - n[i + 1]) + Math.abs(a[i + 2] - n[i + 2]) > 30) d++;
            return { n: d };
          });
          ok(px.n > 30, `${tag} ${A.id}: the covers here (${coversHere.join(', ')}) drawn on the model: ${px.n} pixels change without them`);
        }
        for (const p of here) {
          const m = await ev((id) => {
            const e = document.querySelector(`.fl-walk-pt[data-pt="${id}"]`), st = document.querySelector('.fl-stage').getBoundingClientRect();
            if (!e || e.hidden) return null;
            const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);
            return { x, y, w: r.width, h: r.height, inside: r.left >= st.left && r.right <= st.right && r.top >= st.top && r.bottom <= st.bottom, top: !!h && (h === e || e.contains(h)), at: h ? (h.className && h.className.baseVal === undefined ? h.className : h.tagName) : 'none' };
          }, p.id);
          ok(m && m.w >= 44 - 0.01 && m.h >= 44 - 0.01 && m.inside && m.top,   // a marker is 44 px; its box measures 43.99998 at some sub-pixel offsets
            `${tag} ${p.id}: marker ${m ? `${m.w}x${m.h} px at ${Math.round(m.x)},${Math.round(m.y)}, inside ${m.inside}, on top ${m.top} (${m.at})` : 'not shown'}`);
          if (!m) continue;
          await press(m.x, m.y); await frames(3);
          const c = await ev((id) => {
            const F = window.__flight, el = document.querySelector('.fl-walk-card'), r = el.getBoundingClientRect(), st = document.querySelector('.fl-stage').getBoundingClientRect();
            const under = [...document.querySelectorAll('.fl-walk-pt')].filter((e) => !e.hidden).filter((e) => { const q = e.getBoundingClientRect(); return q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom; }).map((e) => e.dataset.pt);
            return { card: F.walk.card, shown: !el.hidden, title: el.querySelector('#flWalkT').textContent, check: el.querySelector('[data-wcheck]').textContent, svg: !!el.querySelector('[data-wseen] svg'), seen: el.querySelector('[data-wseen]').textContent,
              inside: r.left >= st.left - 0.5 && r.right <= st.right + 0.5 && r.top >= st.top - 0.5 && r.bottom <= st.bottom + 0.5, under, acts: [...el.querySelectorAll('[data-wact]')].map((e) => e.dataset.wact) };
          }, p.id);
          ok(c.card === p.id && c.shown && c.title === p.name_ar && c.check === PH.check(p.id) && c.inside && !c.under.length,
            `${tag} ${p.id}: its card «${c.title}», the paid check words (placeholder ${c.check === PH.check(p.id)}), inside the stage ${c.inside}, over no marker ${c.under.join(', ') || 'none'}`);
          // the markers beside the card stand at their parts (ق202): the ones whose part is behind the card wait for it to close, they
          // are not lined up at its edge; the part the card speaks of is in sight
          const mk = await ev((id) => {
            const st = document.querySelector('.fl-stage').getBoundingClientRect(), q = document.querySelector('.fl-walk-card').getBoundingClientRect(), card = { l: q.left - st.left, r: q.right - st.left, t: q.top - st.top, b: q.bottom - st.top };
            const lines = [...document.querySelectorAll('.fl-walk-ln')], pts = [...document.querySelectorAll('.fl-walk-pt')], N = (l, k) => Number(l.getAttribute(k));
            const all = pts.map((e, i) => { if (e.hidden) return null; const r = e.getBoundingClientRect(), x = r.left - st.left + r.width / 2, y = r.top - st.top + r.height / 2, l = lines[i], led = l.getAttribute('visibility') === 'visible'; return { id: e.dataset.pt, x, y, ax: led ? N(l, 'x1') : x, ay: led ? N(l, 'y1') : y }; }).filter(Boolean);
            const under = (a) => a.ax > card.l && a.ax < card.r && a.ay > card.t && a.ay < card.b;
            return { n: all.length, behind: all.filter((a) => a.id !== id && under(a)).map((a) => a.id), own: all.find((a) => a.id === id) || null, ownUnder: all.some((a) => a.id === id && under(a)), side: document.querySelector('.fl-walk-card').dataset.side };
          }, p.id);
          ok(mk.own && !mk.behind.length && !mk.ownUnder, `${tag} ${p.id}: the card at the ${mk.side} side, its part in sight ${!mk.ownUnder}, ${mk.n} markers shown, none for a part behind the card (${mk.behind.join(', ') || 'none'})`);
          if (p.id === POINTS[0].id) ok(await ev(() => { const c = document.querySelector('.fl-stage .fl-chip'); return !!c && !c.getBoundingClientRect().width; }), `${tag} the state's chip steps aside while the walk-around is open (half of it showed beside the card)`);
          if (p.show) ok(c.svg, `${tag} ${p.id}: the ${p.show} drawing in the card`);
          if (p.show === 'dipstick') {   // its marks beside the stick and inside the drawing (in RTL they lay over the stick)
            const dp = await ev(() => { const s = document.querySelector('[data-wseen] svg'), r = s.getBoundingClientRect(), k = s.querySelector('rect').getBoundingClientRect(); return [...s.querySelectorAll('text')].map((t) => { const q = t.getBoundingClientRect(); return { t: t.textContent, off: q.left >= k.right || q.right <= k.left, inside: q.left >= r.left && q.right <= r.right }; }); });
            ok(dp.length === 3 && dp.every((x) => x.off && x.inside), `${tag} ${p.id}: the dipstick's marks beside it, inside the drawing: ${dp.map((x) => `${x.t} ${x.off && x.inside}`).join(', ')}`);
          }
          // the answer is in sight without a scroll (it was cut at the card's foot on a phone with the real texts)
          const an = await ev(() => { const q = document.querySelector('.fl-walk-card').getBoundingClientRect(); return [...document.querySelectorAll('.fl-walk-card [data-wv], .fl-walk-card [data-wact]')].map((e) => { const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.bottom - 4); return r.bottom <= q.bottom && r.top >= q.top && !!h && h.closest('button') === e; }); });
          ok(an.length >= 2 && an.every(Boolean), `${tag} ${p.id}: its ${an.length} answers in sight: ${an.filter(Boolean).length}`);
          // the covers first; the defect under a cover only once the cover is off
          const wantFirst = p.items.filter((i) => ITEMS[i].kind === 'cover');
          ok(JSON.stringify(c.acts) === JSON.stringify(wantFirst.length ? wantFirst : p.items), `${tag} ${p.id}: the actions offered ${c.acts.join(', ') || 'none'}`);
          if (shotN < 6 && (p.items.length || p.show)) { shotN++; await pg.screenshot({ path: path.join(SHOTS, `walk-${tag}-${shotN}-${p.id}.png`) }); }
          if (p.items.length) {
            for (let k = 0; k < p.items.length + 1; k++) {
              const acts = await ev(() => [...document.querySelectorAll('.fl-walk-card [data-wact]')].map((e) => e.dataset.wact));
              if (!acts.length) break;
              const it = acts[0], hb = await ev(() => ({ holds: window.__flight.walk.holds(), chocks: window.__sim.state().chocks }));
              await pressSel(`.fl-walk-card [data-wact="${it}"]`); await frames(3);
              const r = await ev(() => { const F = window.__flight; return { items: F.walk.state().points.flatMap((x) => x.present), ev: F.walk.events(), chocks: window.__sim.state().chocks, pitot: F.sys.out.fail.pitot_blocked, holds: F.walk.holds(), why: document.querySelector('[data-wwhy]').textContent }; });
              const gone = !r.items.includes(it), evOk = r.ev.some((e) => e.kind === 'walk_act' && e.item === it && e.point === p.id);
              ok(gone && evOk && r.why === PH.why(it), `${tag} ${p.id}: «${it}» acted on by its button: removed ${gone}, event ${evOk}, its why shown ${r.why === PH.why(it)}`);
              if (HOLDERS.includes(it)) {
                const left = HOLDERS.filter((x) => r.items.includes(x));
                ok(hb.chocks && r.chocks === left.length > 0, `${tag} «${it}» removed: ${left.length} holders left (${left.join(', ') || 'none'}), the loop's chocks ${hb.chocks} → ${r.chocks}`);
              }
              if (PITOT.includes(it)) {
                const left = PITOT.filter((x) => r.items.includes(x));
                ok(r.pitot === left.length > 0, `${tag} «${it}» removed: pitot_blocked ${r.pitot} (${left.join(', ') || 'nothing'} left on the pitot)`);
              }
            }
          } else {
            await pressSel('.fl-walk-card [data-wv="ok"]'); await frames(2);
            const r = await ev((id) => ({ ev: window.__flight.walk.events(), mark: (window.__flight.walk.state().points.find((x) => x.id === id) || {}).mark, pressed: document.querySelector('.fl-walk-card [data-wv="ok"]').getAttribute('aria-pressed'), mk: document.querySelector(`.fl-walk-pt[data-pt="${id}"]`).dataset.mark }), p.id);
            const e = r.ev.find((x) => x.kind === 'walk_mark' && x.point === p.id);
            ok(r.mark === 'ok' && e && e.correct && r.pressed === 'true' && r.mk === 'ok', `${tag} ${p.id}: «سليم» pressed: marked ${r.mark}, event correct ${e && e.correct}, the marker coloured ${r.mk}`);
          }
          await pressSel('.fl-walk-card [data-wclose]'); await frames(2);
        }
        if (shotN < 8 && ai === AREAS.length - 1) { shotN++; await pg.screenshot({ path: path.join(SHOTS, `walk-${tag}-${shotN}-${A.id}-done.png`) }); }
      }
      const res = await ev(() => { const F = window.__flight; return { r: F.walk.result(), holds: F.walk.holds(), chocks: window.__sim.state().chocks, pitot: F.sys.out.fail.pitot_blocked, prog: document.querySelector('[data-wprog]').textContent }; });
      ok(res.r.complete && res.r.marked === POINTS.length && res.r.correct === POINTS.length && !res.r.missed.length && !res.r.wrong.length,
        `${tag} the result: ${res.r.marked}/${res.r.total} marked, ${res.r.correct} right, missed ${res.r.missed.length}, wrong ${res.r.wrong.length}, complete ${res.r.complete} («${res.prog}»)`);
      ok(!res.holds.wheels && !res.chocks && res.pitot === false, `${tag} everything off: the wheels free (loop chocks ${res.chocks}), the pitot clear (${res.pitot})`);
      // ---- «إنهاء الجولة»
      await pressSel('[data-wend]'); await frames(4);
      const e = await ev(() => { const F = window.__flight, c = document.querySelector('.fl-ctl'); return { open: F.walk.isOpen, cam: F.state().fly.cam, pressed: document.querySelector('[data-walk]').getAttribute('aria-pressed'), shown: [...document.querySelectorAll('.fl-walk-pt')].filter((x) => !x.hidden).length, ctl: !!c && !c.hidden, walkHidden: document.querySelector('.fl-walk').hidden }; });
      ok(!e.open && e.cam === 'cockpit' && e.pressed === 'false' && !e.shown && e.walkHidden && e.ctl, `${tag} «إنهاء الجولة»: closed, camera ${e.cam}, no marker left (${e.shown}), the controls overlay back ${e.ctl}`);
      const e2 = await ev(() => { const t = document.querySelector('.fl-toast'), b = document.querySelector('[data-walk]'); return { toast: t && 'on' in t.dataset ? t.textContent : '', left: b.dataset.left || '' }; });
      ok(!/ما زال على الطائرة/.test(e2.toast) && !e2.left, `${tag} everything off: no «still on» toast (${e2.toast || 'none'}), no count on the walk button (${e2.left || 'none'})`);
      // the words over the scene: the state's chip, or where the strip under the windshield holds no more than the dark displays' hint
      // (a cold ramp, ق201), that hint in its place; neither lies on a control
      const ch = await ev(() => {
        const R = (e) => e && e.getBoundingClientRect(), shown = (q) => { const e = document.querySelector(q), r = R(e); return r && r.width ? r : null; };
        const chip = shown('.fl-stage .fl-chip'), hint = shown('.fl-stage .fl-shint'), a = chip || hint, hit = (b) => !!(a && b && b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
        return a && { what: chip ? 'chip' : 'hint', w: Math.round(a.width), made: (document.querySelector('.fl-mstack').dataset.fit || '').split(' ').includes('chip'), pad: hit(R(document.querySelector('.fl-ctl-pad'))), lev: hit(R(document.querySelector('.fl-ctl-levers'))) };
      });
      ok(ch && (ch.what === 'chip' || ch.made) && !ch.pad && !ch.lev, `${tag} back in the seat the words over the scene (${ch && ch.what}, ${ch && ch.w} px) are clear of the yoke pad and the levers`);
      await pg.screenshot({ path: path.join(SHOTS, `walk-${tag}-9-seat.png`) });
    } catch (x) { ok(false, `${tag} threw: ${String(x && x.stack || x).slice(0, 400)}`); }
    ok(!errs.length, `${tag}: no console or page error ${errs.slice(0, 3).join(' | ')}`);
    ok(!far.length, `${tag}: no request to another host ${far.slice(0, 3).join(' ')}`);
    await ctx.close();
  }
  // ---- a text longer than the card: under the card stands the scene, not a hole in it (the browser left the canvas undrawn for the
  // whole length of the scrolled text, down to the bar and behind it). One device pixel a point is enough: two show the same
  {
    const tag = '844x390 at 1x', ctx = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const pg = await ctx.newPage(), dec = await ctx.newPage(); await pg.bringToFront();
    await pg.route('**/api/auth/me', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PAID_ME) }));
    await pg.route('**/api/progress', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"lessons":{},"parts":[],"badges":[],"days":[]}' }));
    await pg.route('**/api/cockpit/1', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ modes: STUB, facts: {} }) }));
    try {
      await pg.goto(U + SOLO);
      await pg.waitForFunction('window.__ck && window.__flight', null, { timeout: 90000 });
      await go(pg, { view: 'fly', start: 'ramp_cold' });   // its frames go on: a held scene draws only what changed
      await pg.waitForFunction('window.__flight && window.__flight.ready && window.__ck.state().start === "ramp_cold" && window.__flight.state().fly.world.pending === 0', null, { timeout: 90000 });
      await reveal(pg, '[data-walk]', (q) => pg.tap(q)); await pg.tap('[data-walk]'); await pg.waitForFunction('window.__flight.walk && window.__flight.walk.isOpen', null, { timeout: 10000 });
      await pg.evaluate((i) => window.__flight.walk.setArea(i), AREAS.findIndex((A) => POINTS.some((q) => q.id === 'right_sump' && q.area === A.id))); await pg.waitForTimeout(800);
      const q = await pg.evaluate(() => {
        window.__flight.walk.openCard('right_sump'); const c = document.querySelector('.fl-walk-card'), b = document.querySelector('.fl-walk-bar');
        c.querySelector('[data-wcheck]').textContent = 'كلام بديل طويل '.repeat(20); c.style.boxShadow = 'none'; b.style.visibility = 'hidden';
        const r = c.getBoundingClientRect(), k = b.getBoundingClientRect(); return { x: r.left + 20, y: r.bottom + 2, width: r.width - 40, height: k.bottom - r.bottom - 12, over: c.scrollHeight - c.clientHeight };
      });
      await pg.waitForTimeout(600);
      const png = (await pg.screenshot()).toString('base64');   // the whole page: a clipped picture does not show the fault
      const hole = await dec.evaluate(async ({ d, q }) => {   // the share of the band in the stage's own ground (#0E0E11: nothing drawn there)
        const im = new Image(); im.src = 'data:image/png;base64,' + d; await im.decode();
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const p = x.getImageData(q.x, q.y, q.width, q.height).data; let n = 0;
        for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - 14) + Math.abs(p[i + 1] - 14) + Math.abs(p[i + 2] - 17) < 6) n++;
        return n / (p.length / 4);
      }, { d: png, q });
      ok(q.over > 20 && hole < 0.2, `${tag} right_sump: with ${q.over} px of text to scroll, ${Math.round(hole * 100)} % of the ${Math.round(q.height)} px under the card is undrawn`);
    } catch (x) { ok(false, `${tag} threw: ${String(x && x.stack || x).slice(0, 400)}`); }
    await ctx.close();
  }
  await b.close(); srv.close();
  for (const m of oks) console.log('ok   ' + m);
  for (const m of fails) console.log('FAIL ' + m);
  console.log(fails.length ? `WALK FAILED: ${fails.length} of ${oks.length + fails.length}` : `WALK OK: ${oks.length} checks`);
  process.exit(fails.length ? 1 : 0);
})();
