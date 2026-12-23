// The lessons' motions in a browser (tools/SPEC.md): the six lessons in the app, on a phone (Arabic, touch) and on a desktop (English, mouse),
// with reduced motion, and in the lessons copy (no 3D there). Needs npm run build and node tools/pages/review_book.mjs. MOTION_PART=phone|desk|calm|copy runs one part.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '../dist/claude'), IDS = ['E051', 'E058', 'E074', 'P030', 'P063', 'P055'], AR = /[\u0600-\u06ff]/, SCENE = { E051: 'flaps_extend', E058: 'wheel_explode', E074: 'fuel_flow', P030: 'pfd_tour', P063: 'traffic_pattern', P055: 'wind_triangle' };
let n = 0; const bad = [], ok = (c, m) => { n++; if (!c) { bad.push(m); console.log('FAIL', m); } };
const st = (pg) => pg.evaluate(() => document.querySelector('#lArt figure[data-motion]')._mo.state());
const pic = (pg) => pg.evaluate(() => { const c = document.querySelector('#lArt figure[data-motion] canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0, lit = 0; for (let i = 0; i < d.length; i += 4) { h = (h * 31 + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7) | 0; if (d[i] + d[i + 1] + d[i + 2] > 150) lit++; } return { h, lit: lit / (d.length / 4) }; });
const set = (pg, p) => pg.evaluate((v) => { const m = document.querySelector('#lArt figure[data-motion]')._mo; m.pause(); m.seek(v); }, p);
async function open(b, o, lang) {
  const c = await b.newContext(o), pg = await c.newPage(); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(String(e).slice(0, 300))); pg.on('console', (m) => { if (m.type() === 'error') pg.errs.push(m.text().slice(0, 300)); });
  await pg.goto(o.base + '/index.html'); await pg.waitForFunction('typeof setTab==="function"&&typeof bwClose==="function"', null, { timeout: 60000 });
  await pg.evaluate((l) => { try { if (BW.open) bwClose(); } catch (e) {} if (IL.lang !== l) ilSetLang(l); }, lang); return pg;
}
async function lesson(pg, id) {
  const t0 = Date.now(); await pg.evaluate((i) => c7OpenLesson(i), id); await pg.waitForFunction((i) => { const f = document.querySelector('#lArt figure[data-motion]'); return f && f._mo && f.dataset.motion === i; }, SCENE[id], { timeout: 30000 }).catch(() => ok(false, id + ': its motion does not open'));
  await pg.evaluate(() => document.querySelector('#lArt figure[data-motion] .mo-stage').scrollIntoView({ block: 'center' }));
  await pg.waitForFunction(() => { const f = document.querySelector('#lArt figure[data-motion]'); return f._mo.state().frames > 0 && f.querySelector('.mo-msg').hidden; }, null, { timeout: 60000 }).catch(() => ok(false, id + ': no picture')); return Date.now() - t0;
}
async function common(pg, id, tag, lang) {
  const w = `${id} ${tag}`; await set(pg, 0.37); const a = await pic(pg); await set(pg, 0.93); const z = await pic(pg); await set(pg, 0.37); const a2 = await pic(pg);
  ok(a.h === a2.h, `${w}: back to the same place, the same picture`); ok(a.h !== z.h, `${w}: the picture changes along the slider`); ok(a.lit > 0.004 && z.lit > 0.004, `${w}: something is drawn (${a.lit.toFixed(4)})`);
  const d = await pg.evaluate(() => { const f = document.querySelector('#lArt figure[data-motion]'), r = (e) => e.getBoundingClientRect(), on = [...f.querySelectorAll('.mo-steps li.on')]; return { side: document.documentElement.scrollWidth - innerWidth, small: [...f.querySelectorAll('.mo-bar button')].filter((b) => r(b).height < 44 || r(b).width < 44).length, nums: [...f.querySelectorAll('.mo-nums button')].filter((b) => r(b).height < 24 || r(b).width < 24).length, on: on.length, shown: [...f.querySelectorAll('.mo-steps li')].filter((l) => getComputedStyle(l).visibility === 'visible').length, text: f.textContent, img: f.querySelector('canvas').getAttribute('aria-label'), val: f.querySelector('.mo-range').getAttribute('aria-valuetext') }; });
  ok(d.side <= 0, `${w}: no sideways scroll (${d.side})`); ok(!d.small && !d.nums, `${w}: buttons big enough for a finger`); ok(d.on === 1 && d.shown === 1, `${w}: one step's text at a time (${d.on}/${d.shown})`); ok(!!d.img && !!d.val, `${w}: names for a screen reader`);
  ok(lang === 'en' ? !AR.test(d.text) : AR.test(d.text), `${w}: texts in ${lang}`); ok(!/\{\{|undefined|NaN/.test(d.text), `${w}: no loose marks in the text`);
}
const parts = {
  async phone(b, base) {
    const pg = await open(b, { base, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, 'ar');
    for (const id of IDS) { const ms = await lesson(pg, id); await common(pg, id, '390 ar', 'ar'); const s = await st(pg); console.log(`  ${id}: first picture ${ms} ms, ${s.ms.toFixed(1)} ms a picture`);
      await pg.locator('#lArt .mo-nums button').nth(2).tap(); const q = await st(pg); ok(q.step === 2 && !q.run, `${id}: a tap on step 3 goes there and stays`); }
    ok(!pg.errs.length, 'phone: no errors ' + pg.errs.join(' | ')); await pg.context().close();
  },
  async desk(b, base) {
    const pg = await open(b, { base, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, 'en');
    for (const id of IDS) { await lesson(pg, id); await common(pg, id, '1280 en', 'en'); }
    await lesson(pg, 'P055'); await set(pg, 0); const F = pg.locator('#lArt figure[data-motion]'), rng = F.locator('.mo-range'), play = F.locator('.mo-play');
    await play.click(); await pg.waitForTimeout(1200); const r1 = await st(pg); ok(r1.run && r1.p > 0.01, 'play: the motion runs ' + JSON.stringify(r1)); await play.click(); const r2 = await st(pg); await pg.waitForTimeout(500); const r3 = await st(pg); ok(!r3.run && r3.p === r2.p && r3.frames === r2.frames, 'pause: it stands still and draws nothing');
    const bx = await rng.boundingBox();   // read after the clicks: a click may scroll the page
    await pg.mouse.move(bx.x + bx.width * 0.2, bx.y + bx.height / 2); await pg.mouse.down(); await pg.mouse.move(bx.x + bx.width * 0.7, bx.y + bx.height / 2, { steps: 8 }); const m1 = await st(pg); await pg.mouse.move(bx.x + bx.width * 0.4, bx.y + bx.height / 2, { steps: 6 }); const m2 = await st(pg); await pg.mouse.up(); ok(Math.abs(m1.p - 0.7) < 0.06 && Math.abs(m2.p - 0.4) < 0.06, `drag forwards and back follows the hand (${m1.p}, ${m2.p})`);
    await rng.focus(); await pg.keyboard.press('ArrowRight'); const k1 = await st(pg); await pg.keyboard.press('ArrowLeft'); const k2 = await st(pg); ok(k1.p > m2.p && Math.abs(k2.p - m2.p) < 0.002, 'arrow keys move it both ways'); await pg.keyboard.press('PageUp'); ok((await st(pg)).step === k2.step + 1, 'PageUp: the next step');
    await F.locator('.mo-again').click(); ok((await st(pg)).p === 0, 'restart: back to the start'); await play.click(); await pg.evaluate(() => scrollTo(0, 0)); await pg.waitForTimeout(400); const h1 = await st(pg); await pg.waitForTimeout(500); const h2 = await st(pg); ok(h1.frames === h2.frames, 'out of sight: no drawing');
    await lesson(pg, 'P063'); ok((await pg.evaluate(() => document.querySelectorAll('figure[data-motion]').length)) === 1, 'another lesson: one motion on the page'); ok(!pg.errs.length, 'desktop: no errors ' + pg.errs.join(' | ')); await pg.context().close();
  },
  async calm(b, base) {
    const pg = await open(b, { base, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce' }, 'ar');
    for (const id of ['E058', 'E074']) { await lesson(pg, id); await pg.waitForTimeout(700); const a = await st(pg); ok(!a.run && a.p === 0, `${id} reduced motion: nothing starts by itself`); const pl = pg.locator('#lArt .mo-play'); ok((await pl.textContent()).includes('الخطوة'), `${id} reduced motion: the button goes to the next step`); await pl.tap(); const c = await st(pg); await pg.waitForTimeout(400); const e = await st(pg); ok(c.step === 1 && !c.run && e.frames === c.frames, `${id} reduced motion: one still picture a step`); }
    ok(!pg.errs.length, 'reduced motion: no errors ' + pg.errs.join(' | ')); await pg.context().close();
  },
  async copy(b, base) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }), pg = await c.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    for (const [id, run] of [['P055', true], ['E058', false]]) { await pg.goto(`${base}/lessons.html#${id}`); const d = await pg.evaluate(async (i) => { const f = document.querySelector(`[data-v="${i}"] figure[data-motion]`); f.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 500)); f._mo.pause(); f._mo.seek(0.6); return { fr: f._mo.state().frames, msg: f.querySelector('.mo-msg').hidden ? '' : f.querySelector('.mo-msg').textContent, steps: f.querySelectorAll('.mo-steps li').length }; }, id); ok(run ? d.fr > 0 && !d.msg : d.msg.includes('داخل التطبيق'), `lessons copy ${id}: ${JSON.stringify(d)}`); ok(d.steps >= 3, `lessons copy ${id}: its steps are there`); }
    ok(!errs.length, 'lessons copy: no errors ' + errs.join(' | ')); await c.close();
  },
};
(async () => {
  const s = http.createServer((q, r) => { const f = path.join(DIR, q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); fs.createReadStream(f).pipe(r); }); await new Promise((r) => s.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), base = `http://127.0.0.1:${s.address().port}`;
  for (const k of (process.env.MOTION_PART || 'phone,desk,calm,copy').split(',')) try { await parts[k](b, base); } catch (e) { ok(false, `${k}: ${String(e.stack || e).slice(0, 500)}`); }
  await b.close(); s.close(); console.log(bad.length ? `MOTION FAILED: ${bad.length} of ${n}` : `MOTION OK: ${n} checks`); process.exit(bad.length ? 1 : 0);
})();
